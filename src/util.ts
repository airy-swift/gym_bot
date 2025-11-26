const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const computeDateRange = (): { start: string; end: string } => {
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() + 8);
  const endDate = new Date(today.getFullYear(), today.getMonth() + 2, 0);
  return {
    start: formatDate(startDate),
    end: formatDate(endDate),
  };
};

export const buildSearchUrl = (baseSearchUrl: string): string => {
  const { start, end } = computeDateRange();
  const url = new URL(baseSearchUrl);
  url.searchParams.set('usd', start);
  url.searchParams.set('ued', end);
  return url.toString();
};

export const sendLineNotification = async (text: string): Promise<void> => {
  const url = 'https://api.line.me/v2/bot/message/push';
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${'AH0b2h8vrlknqLMk4X/FLjmbAMGxd6u3Xhkeat36PUcCSvCQ4DBEV1HfOEOtJ7qEBS4slZhaeuKsE+iJlLxtPozGN1RFXaomAsuVkBd2HRL4z2SjYRrECTA3EquZ8hOT0d14X3Kmd9AxPzS8zFSZewdB04t89/1O/w1cDnyilFU='}`,
  };
  const body = {
    to: 'Ua90a4bb44681d318279eab45d9269b87',
    messages: [
      {
        type: 'text',
        text,
      },
    ],
  };
  const resp = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const respBody = await resp.text();
    throw new Error(`LINE push failed (${resp.status}): ${respBody}`);
  }
};
