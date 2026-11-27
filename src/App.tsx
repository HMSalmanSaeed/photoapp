import { useEffect, useState } from 'react';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { generateClient } from 'aws-amplify/data';
import { fetchAuthSession, fetchUserAttributes } from 'aws-amplify/auth';
import { uploadData, getUrl } from 'aws-amplify/storage';
import { get } from 'aws-amplify/api';
import type { Schema } from '../amplify/data/resource';

const client = generateClient<Schema>();
type PhotoWithUrl = Schema['Photo']['type'] & { url?: string };

function Gallery({ signOut }: { signOut?: () => void }) {
  const [email, setEmail] = useState('');
  const [photos, setPhotos] = useState<PhotoWithUrl[]>([]);
  const [groups, setGroups] = useState<string[]>([]);
  const [caption, setCaption] = useState('');
  const [status, setStatus] = useState('');
  const [apiResult, setApiResult] = useState('');

  async function loadPhotos() {
    const { data } = await client.models.Photo.list(); // GraphQL (AppSync)
    const withUrls = await Promise.all(
      data.map(async (p) => {
        const { url } = await getUrl({ path: p.s3Key }); // S3 signed URL
        return { ...p, url: url.toString() };
      }),
    );
    setPhotos(withUrls);
  }

  useEffect(() => {
    (async () => {
      const attrs = await fetchUserAttributes();
      setEmail(attrs.email ?? '');
      const session = await fetchAuthSession();
      const g = session.tokens?.idToken?.payload['cognito:groups'];
      setGroups(Array.isArray(g) ? (g as string[]) : []);
      await loadPhotos();
    })().catch((e) => setStatus(String(e)));
  }, []);

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus('Uploading...');
    try {
      const result = await uploadData({
        path: ({ identityId }) => `photos/${identityId}/${Date.now()}-${file.name}`,
        data: file,
        options: { contentType: file.type },
      }).result;
      await client.models.Photo.create({ caption, s3Key: result.path });
      setCaption('');
      setStatus('Uploaded!');
      await loadPhotos();
    } catch (err) {
      setStatus(`Upload failed: ${String(err)}`);
    }
  }

  async function callRest(path: string, withAuth: boolean) {
    try {
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();
      const op = get({
        apiName: 'photoRestApi',
        path,
        options: { headers: withAuth && token ? { Authorization: token } : {} },
      });
      const { body } = await op.response;
      setApiResult(JSON.stringify(await body.json(), null, 2));
    } catch (err) {
      setApiResult(`Error: ${String(err)}`);
    }
  }

  return (
    <main style={{ maxWidth: 900, margin: '0 auto', padding: 16, fontFamily: 'sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>PhotoApp</h1>
        <div>
          {email} [{groups.join(', ') || 'no group'}] <button onClick={signOut}>Sign out</button>
        </div>
      </header>

      <section>
        <h2>Upload a picture</h2>
        <input
          placeholder="Caption"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />{' '}
        <input type="file" accept="image/*" onChange={onUpload} />
        <p>{status}</p>
      </section>

      <section>
        <h2>REST API (API Gateway + Lambda)</h2>
        <button onClick={() => callRest('health', false)}>Public /health</button>{' '}
        <button onClick={() => callRest('whoami', true)}>Protected /whoami</button>{' '}
        <button onClick={() => callRest('boom', false)}>/boom (demo error)</button>
        <pre>{apiResult}</pre>
      </section>

      <section>
        <h2>Gallery</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 200px)', gap: 12 }}>
          {photos.map((p) => (
            <figure key={p.id} style={{ margin: 0 }}>
              <img
                src={p.url}
                alt={p.caption ?? ''}
                style={{ width: 200, height: 200, objectFit: 'cover' }}
              />
              <figcaption>{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </main>
  );
}

export default function App() {
  return (
    <Authenticator socialProviders={['google']}>
      {({ signOut }) => <Gallery signOut={signOut} />}
    </Authenticator>
  );
}
