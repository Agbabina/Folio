
namespace Folio.Models;

public enum BlockType
{
    Paragraph,
    Heading1,
    Heading2,
    Heading3,
    Heading4,
    Heading5,
    Heading6,

    Todo,
    BulletedList,
    NumberedList,

    Toggle,
    Quote,
    Divider,

    Code,
    InlineCode,

    Image,

    Information,
    DangerZone,
    Warning,
    Example,

    InlineEquation,
    BlockEquation,
    MathSection = 23
}
