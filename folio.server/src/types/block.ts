/** Mirrors Folio.Models.BlockType. Keep numeric values aligned with the C# enum. */
export const BlockType = {
    Paragraph: 0,
    Heading1: 1,
    Heading2: 2,
    Heading3: 3,
    Heading4: 4,
    Heading5: 5,
    Heading6: 6,
    Todo: 7,
    BulletedList: 8,
    NumberedList: 9,
    Toggle: 10,
    Quote: 11,
    Divider: 12,
    Code: 13,
    InlineCode: 14,
    Image: 15,
    Information: 16,
    DangerZone: 17,
    Warning: 18,
    Example: 19,
    InlineEquation: 20,
    BlockEquation: 21,
} as const;

export type BlockType = (typeof BlockType)[keyof typeof BlockType];

export interface FolioBlockDto {
    id: string;
    pageId: string;
    type: BlockType;
    content: string;
    position: number;
    createdAt: string;
    updatedAt: string;
}

export interface CreateBlockInput {
    pageId: string;
    type: BlockType;
    content: string;
    position: number;
}
