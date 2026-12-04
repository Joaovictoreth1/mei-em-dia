type ShareTarget = Pick<Navigator, 'share' | 'clipboard'>;

export async function shareWebReceipt(target: Partial<ShareTarget>, title: string, text: string) {
  if (typeof target.share === 'function') {
    try {
      await target.share({ title, text });
      return 'shared';
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled';
    }
  }
  if (!target.clipboard) return 'unavailable';
  try {
    await target.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'unavailable';
  }
}
