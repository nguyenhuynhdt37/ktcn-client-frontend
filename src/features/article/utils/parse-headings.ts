import { sanitizeRichHtml } from "@/shared/lib/security";

export interface HeadingItem {
  id: string;
  text: string;
  level: number;
}

/**
 * Chuyển đổi chuỗi tiếng Việt có dấu và các ký tự đặc biệt thành dạng slug không dấu
 */
export function slugify(str: string): string {
  if (!str) return "";
  
  let slug = str.toLowerCase();

  // Thay thế ký tự tiếng Việt có dấu
  slug = slug.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a");
  slug = slug.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e");
  slug = slug.replace(/ì|í|ị|ỉ|ĩ/g, "i");
  slug = slug.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o");
  slug = slug.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u");
  slug = slug.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y"); // Hỗ trợ cả y dấu huyền
  slug = slug.replace(/ỳ/g, "y");
  slug = slug.replace(/đ/g, "d");

  // Loại bỏ ký tự đặc biệt, chỉ giữ lại chữ cái, số, khoảng trắng và dấu gạch ngang
  slug = slug.replace(/[^a-z0-9\s-]/g, "");

  // Thay thế nhiều khoảng trắng thành một khoảng trắng và trim
  slug = slug.replace(/\s+/g, " ").trim();

  // Thay thế khoảng trắng thành dấu gạch ngang
  slug = slug.replace(/\s/g, "-");

  // Rút gọn nhiều dấu gạch ngang liên tiếp
  slug = slug.replace(/-+/g, "-");

  // Loại bỏ dấu gạch ngang ở đầu và cuối chuỗi
  slug = slug.replace(/^-+|-+$/g, "");

  return slug;
}

/** Đổi các ký tự mà bộ lọc đã escape về dạng chữ; "&amp;" phải xử lý sau cùng. */
function decodeText(html: string): string {
  return html
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}

/**
 * Lọc HTML nội dung bài viết, trích xuất headings H2 & H3 và gắn ID neo (anchor link)
 * tương ứng vào thẻ heading. `cleanHtml` là đầu ra trực tiếp của bộ lọc: không sửa
 * chuỗi này trước khi hiển thị.
 */
export function parseHeadings(htmlContent: string): {
  cleanHtml: string;
  headings: HeadingItem[];
} {
  if (!htmlContent) {
    return { cleanHtml: "", headings: [] };
  }

  const safeHtml = sanitizeRichHtml(htmlContent);
  const headings: HeadingItem[] = [];
  const headingIds: (string | undefined)[] = [];
  let headingCount = 0;
  let previousEnd = 0;

  // Bộ lọc đã escape ký tự ">" trong thuộc tính nên regex tìm đúng điểm kết thúc thẻ mở
  for (const match of safeHtml.matchAll(/<h([23])(?:\s[^>]*)?>/g)) {
    const contentStart = match.index + match[0].length;
    const contentEnd = safeHtml.indexOf(`</h${match[1]}>`, contentStart);

    // Loại bỏ các thẻ HTML lồng nhau bên trong heading (như <strong>, <span>, <a>) để lấy text thuần
    // (chỉ dùng làm chữ thuần, không chèn vào HTML)
    const text = decodeText(
      safeHtml.slice(contentStart, contentEnd).replace(/<[^>]+>/g, ""),
    ).trim();

    // Bỏ qua heading rỗng hoặc nằm lồng trong heading trước đó
    if (!text || contentEnd < 0 || match.index < previousEnd) {
      headingIds.push(undefined);
      continue;
    }
    previousEnd = contentEnd;

    let baseId = slugify(text);
    if (!baseId) {
      headingCount++;
      baseId = `muc-luc-${headingCount}`;
    }

    // Đảm bảo id duy nhất bằng cách thêm hậu tố nếu bị trùng lặp
    let uniqueId = baseId;
    let suffix = 1;
    while (headings.some((h) => h.id === uniqueId)) {
      uniqueId = `${baseId}-${suffix++}`;
    }

    headings.push({ id: uniqueId, text, level: Number(match[1]) });
    headingIds.push(uniqueId);
  }

  return { cleanHtml: sanitizeRichHtml(safeHtml, headingIds), headings };
}
