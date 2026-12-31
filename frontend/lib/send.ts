/** Posts a visitor's form. Resolves to '' when it is saved, or to a sentence saying what went wrong. */
export async function send(url: string, data: unknown): Promise<string> {
  try {
    const answer = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (answer.ok) return '';
    return (await answer.json()).error || 'That did not work. Please try again.';
  } catch {
    return 'We could not reach our server. Nothing was sent, so please try again.';
  }
}
