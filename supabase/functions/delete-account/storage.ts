// Lists every object under `<prefix>/` in a bucket (folders are walked recursively) via the Storage API.
export type Fetch = typeof fetch;

interface Entry {
  name: string;
  id: string | null;
}

export async function listAll(base: string, headers: Record<string, string>, bucket: string, prefix: string, f: Fetch = fetch): Promise<string[]> {
  const out: string[] = [];
  const stack = [prefix];
  while (stack.length > 0) {
    const dir = stack.pop() as string;
    for (let offset = 0; ; offset += 1000) {
      const res = await f(`${base}/storage/v1/object/list/${bucket}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ prefix: dir, limit: 1000, offset }),
      });
      if (!res.ok) throw new Error(`list ${bucket}: ${res.status}`);
      const page = (await res.json()) as Entry[];
      for (const e of page) {
        const path = `${dir}/${e.name}`;
        // Folders come back without an id.
        if (e.id === null) stack.push(path);
        else out.push(path);
      }
      if (page.length < 1000) break;
    }
  }
  return out;
}

export async function removeAll(base: string, headers: Record<string, string>, bucket: string, paths: string[], f: Fetch = fetch): Promise<void> {
  for (let i = 0; i < paths.length; i += 500) {
    const res = await f(`${base}/storage/v1/object/${bucket}`, {
      method: 'DELETE',
      headers,
      body: JSON.stringify({ prefixes: paths.slice(i, i + 500) }),
    });
    if (!res.ok) throw new Error(`remove ${bucket}: ${res.status}`);
  }
}
