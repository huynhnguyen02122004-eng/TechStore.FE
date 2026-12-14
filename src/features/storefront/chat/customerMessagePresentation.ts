export function formatMessageTime(sentAt: string) {
  const date = new Date(sentAt);
  if (!Number.isFinite(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(date);
}

export function getMessageRoleLabel(role: string) {
  switch (role.toUpperCase()) {
    case 'AI':
      return 'Trợ lý AI';
    case 'ADMIN':
      return 'Tư vấn viên';
    default:
      return '';
  }
}

export function isSafeAttachmentUrl(value: string | null): value is string {
  if (!value || value.length > 1000) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'res.cloudinary.com';
  } catch {
    return false;
  }
}
