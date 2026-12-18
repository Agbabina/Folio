import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, shareReplay, switchMap, tap, throwError } from 'rxjs';

interface Session { accessToken: string; refreshToken: string; }

@Injectable({ providedIn: 'root' })
export class Auth {
  private http = inject(HttpClient);
  private refreshing?: Observable<Session>;
  session = signal<Session | null>(JSON.parse(localStorage.getItem('session') ?? 'null'));

  private save(s: Session | null) {
    localStorage.setItem('session', JSON.stringify(s));
    this.session.set(s);
  }

  signIn(action: 'login' | 'register', body: object) {
    return this.http.post<Session>(`/api/auth/${action}`, body).pipe(tap(s => this.save(s)));
  }

  logout() {
    this.http.post('/api/auth/logout', { refreshToken: this.session()?.refreshToken }).subscribe();
    this.save(null);
  }

  // Shared, because using a refresh token twice ends the session.
  refresh() {
    return this.refreshing ??= this.http
      .post<Session>('/api/auth/refresh', { refreshToken: this.session()?.refreshToken })
      .pipe(
        tap(s => this.save(s)),
        catchError(e => { if (e.status === 401) this.save(null); return throwError(() => e); }),
        finalize(() => (this.refreshing = undefined)),
        shareReplay(1));
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.url.startsWith('/api/auth')) return next(req);
  const auth = inject(Auth);
  const send = () => next(req.clone({
    setHeaders: { Authorization: `Bearer ${auth.session()?.accessToken}` }
  }));
  return send().pipe(catchError((e: HttpErrorResponse) =>
    e.status === 401 ? auth.refresh().pipe(switchMap(send)) : throwError(() => e)));
};
