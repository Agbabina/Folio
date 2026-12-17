import { useMemo, useState } from 'react';
import type { Block } from '../lib/folio';
import './DatabaseBlock.css';

type Property = { id: string; name: string; kind: 'text' | 'status' | 'date' | 'number' | 'select' };
type RecordRow = { id: string; values: Record<string, string> };
type DatabaseData = { name: string; properties: Property[]; records: RecordRow[] };
const starter = (): DatabaseData => ({
  name: 'React Learning Tracker',
  properties: [
    { id: 'topic', name: 'Topic', kind: 'text' },
    { id: 'status', name: 'Status', kind: 'status' },
    { id: 'due', name: 'Due date', kind: 'date' },
    { id: 'priority', name: 'Priority', kind: 'select' }
  ],
  records: [
    { id: crypto.randomUUID(), values: { topic: 'React components', status: 'Done', due: '', priority: 'High' } },
    { id: crypto.randomUUID(), values: { topic: 'React Hooks', status: 'In progress', due: '', priority: 'High' } },
    { id: crypto.randomUUID(), values: { topic: 'React Router', status: 'Not started', due: '', priority: 'Medium' } }
  ]
});
function readData(raw: string): DatabaseData {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.properties) && Array.isArray(parsed.records)) return parsed as DatabaseData;
  } catch { /* initialise a fresh database */ }
  return starter();
}
export function DatabaseBlock({ block, onSave }: { block: Block; onSave: (block: Block, content: string) => void }) {
  const data = useMemo(() => readData(block.content), [block.content, block.id]);
  const [view, setView] = useState<'table' | 'board' | 'calendar'>('table');
  const [addingProperty, setAddingProperty] = useState(false);
  const [newProperty, setNewProperty] = useState('');
  const [addingRecord, setAddingRecord] = useState(false);
  const [newRecord, setNewRecord] = useState('');
  const save = (next: DatabaseData) => onSave(block, JSON.stringify(next));
  const patchRecord = (id: string, property: string, value: string) => save({ ...data, records: data.records.map(record => record.id === id ? { ...record, values: { ...record.values, [property]: value } } : record) });
  const statusProperty = data.properties.find(property => property.kind === 'status') || data.properties[0];
  const dateProperty = data.properties.find(property => property.kind === 'date');
  const addRecord = () => {
    if (!newRecord.trim()) return;
    save({ ...data, records: [...data.records, { id: crypto.randomUUID(), values: { [data.properties[0]?.id || 'topic']: newRecord.trim() } }] });
    setNewRecord(''); setAddingRecord(false);
  };
  return <section className="folio-database">
    <header className="folio-database-head">
      <div><span className="folio-database-kicker">DATABASE</span><input className="folio-database-title" aria-label="Database name" value={data.name} onChange={event => save({ ...data, name: event.target.value })}/><small>{data.records.length} records · changes save automatically</small></div>
      <div className="folio-database-views">{(['table','board','calendar'] as const).map(item => <button key={item} className={view === item ? 'active' : ''} onClick={() => setView(item)}>{item[0].toUpperCase()+item.slice(1)}</button>)}</div>
    </header>
    {view === 'table' && <div className="folio-database-scroll"><table className="folio-database-table"><thead><tr><th>Name</th>{data.properties.slice(1).map(property => <th key={property.id}>{property.name}</th>)}<th></th></tr></thead><tbody>{data.records.map(record => <tr key={record.id}><td><input value={record.values[data.properties[0]?.id] || ''} placeholder="Untitled record" onChange={event => patchRecord(record.id, data.properties[0]?.id || 'topic', event.target.value)}/></td>{data.properties.slice(1).map(property => <td key={property.id}>{property.kind === 'status' ? <select value={record.values[property.id] || 'Not started'} onChange={event => patchRecord(record.id, property.id, event.target.value)}><option>Not started</option><option>In progress</option><option>Done</option></select> : property.kind === 'date' ? <input type="date" value={record.values[property.id] || ''} onChange={event => patchRecord(record.id, property.id, event.target.value)}/> : property.kind === 'number' ? <input type="number" value={record.values[property.id] || ''} onChange={event => patchRecord(record.id, property.id, event.target.value)}/> : <input value={record.values[property.id] || ''} onChange={event => patchRecord(record.id, property.id, event.target.value)}/>}</td>)}<td><button className="folio-db-delete" title="Delete record" onClick={() => save({ ...data, records: data.records.filter(item => item.id !== record.id) })}>×</button></td></tr>)}</tbody></table></div>}
    {view === 'board' && <div className="folio-database-board">{['Not started','In progress','Done'].map(status => <section className="folio-database-lane" key={status}><h4>{status}<span>{data.records.filter(record => (record.values[statusProperty?.id || 'status'] || 'Not started') === status).length}</span></h4>{data.records.filter(record => (record.values[statusProperty?.id || 'status'] || 'Not started') === status).map(record => <article className="folio-database-card" key={record.id}><strong>{record.values[data.properties[0]?.id || 'topic'] || 'Untitled'}</strong><select aria-label="Move card" value={record.values[statusProperty?.id || 'status'] || 'Not started'} onChange={event => patchRecord(record.id, statusProperty?.id || 'status', event.target.value)}><option>Not started</option><option>In progress</option><option>Done</option></select></article>)}</section>)}</div>}
    {view === 'calendar' && <div className="folio-database-calendar">{!dateProperty && <p>Add a Date property to organise records on the calendar.</p>}{dateProperty && data.records.map(record => <article key={record.id}><label>{record.values[dateProperty.id] || 'No date'}<input type="date" value={record.values[dateProperty.id] || ''} onChange={event => patchRecord(record.id, dateProperty.id, event.target.value)}/></label><strong>{record.values[data.properties[0]?.id || 'topic'] || 'Untitled'}</strong></article>)}</div>}
    <footer className="folio-database-footer">{addingRecord ? <form onSubmit={event => { event.preventDefault(); addRecord(); }}><input autoFocus value={newRecord} onChange={event => setNewRecord(event.target.value)} placeholder="Record name"/><button type="submit">Add</button><button type="button" onClick={() => setAddingRecord(false)}>Cancel</button></form> : <button onClick={() => setAddingRecord(true)}>＋ New record</button>}
      {addingProperty ? <form onSubmit={event => { event.preventDefault(); if (newProperty.trim()) save({ ...data, properties: [...data.properties, { id: crypto.randomUUID(), name: newProperty.trim(), kind: 'text' }] }); setNewProperty(''); setAddingProperty(false); }}><input autoFocus value={newProperty} onChange={event => setNewProperty(event.target.value)} placeholder="Property name"/><button type="submit">Add property</button></form> : <button onClick={() => setAddingProperty(true)}>＋ Property</button>}
    </footer>
  </section>;
}
