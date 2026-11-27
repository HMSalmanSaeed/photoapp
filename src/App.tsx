import { useEffect, useState } from 'react';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import './App.css';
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
  const [statusKind, setStatusKind] = useState<'' | 'ok' | 'err'>('');
  const [loading, setLoading] = useState(true);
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
    setLoading(false);
  }

  useEffect(() => {
    (async () => {
      const attrs = await fetchUserAttributes();
      setEmail(attrs.email ?? '');
      const session = await fetchAuthSession();
      const g = session.tokens?.idToken?.payload['cognito:groups'];
      setGroups(Array.isArray(g) ? (g as string[]) : []);
      await loadPhotos();
    })().catch((e) => {
      setLoading(false);
      setStatusKind('err');
      setStatus(String(e));
    });
  }, []);

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setStatusKind('');
    setStatus('Uploading...');
    try {
      const result = await uploadData({
        path: ({ identityId }) => `photos/${identityId}/${Date.now()}-${file.name}`,
        data: file,
        options: { contentType: file.type },
      }).result;
      await client.models.Photo.create({ caption, s3Key: result.path });
      setCaption('');
      setStatusKind('ok');
      setStatus('Uploaded!');
      await loadPhotos();
    } catch (err) {
      setStatusKind('err');
      setStatus(`Upload failed: ${String(err)}`);
    } finally {
      input.value = '';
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

  const initial = (email || '?').charAt(0).toUpperCase();

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="logo">📷</span> PhotoApp
          </div>
          <div className="user">
            <div className="badges">
              {groups.length === 0 ? (
                <span className="badge">no group</span>
              ) : (
                groups.map((g) => (
                  <span key={g} className={`badge${g === 'Admins' ? ' admin' : ''}`}>
                    {g}
                  </span>
                ))
              )}
            </div>
            <span className="user-email">{email}</span>
            <span className="avatar">{initial}</span>
            <button className="btn" onClick={signOut}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <div className="hero">
          <h2>Your photo gallery</h2>
          <p>Upload pictures and share them with other signed-in users.</p>
        </div>

        <section className="card">
          <h3>Upload a picture</h3>
          <p className="sub">Stored in Amazon S3, with its record saved through the GraphQL API.</p>
          <div className="upload-grid">
            <input
              className="input"
              placeholder="Add a caption (optional)"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
            <label className="dropzone">
              <span>
                <strong>Choose an image</strong> or drop it here
              </span>
              <input type="file" accept="image/*" onChange={onUpload} />
            </label>
          </div>
          <div className={`status ${statusKind}`} role="status">
            {status}
          </div>
        </section>

        <section className="card">
          <h3>REST API</h3>
          <p className="sub">API Gateway + Lambda. /whoami needs a valid Cognito sign-in.</p>
          <div className="rest-actions">
            <button className="btn" onClick={() => callRest('health', false)}>
              Public /health
            </button>
            <button className="btn primary" onClick={() => callRest('whoami', true)}>
              Protected /whoami
            </button>
            <button className="btn danger" onClick={() => callRest('boom', false)}>
              /boom (demo error)
            </button>
          </div>
          <pre className={`result${apiResult ? '' : ' empty'}`}>
            {apiResult || 'Response will appear here.'}
          </pre>
        </section>

        <section className="card">
          <div className="gallery-head">
            <h3>Gallery</h3>
            <span className="count">
              {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
            </span>
          </div>
          {loading ? (
            <div className="grid">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton" />
              ))}
            </div>
          ) : photos.length === 0 ? (
            <div className="empty-state">
              <div className="big">🖼️</div>
              <p>No photos yet. Upload your first picture above.</p>
            </div>
          ) : (
            <div className="grid">
              {photos.map((p) => (
                <figure key={p.id} className="photo">
                  <img src={p.url} alt={p.caption ?? 'Uploaded photo'} loading="lazy" />
                  <figcaption>
                    <div className="cap">{p.caption || 'Untitled'}</div>
                    <div className="date">
                      {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : ''}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}

function AuthHeader() {
  return (
    <div className="auth-brand">
      <div className="logo">📷</div>
      <h1>PhotoApp</h1>
      <p>Sign in to upload and view pictures</p>
    </div>
  );
}

export default function App() {
  return (
    <Authenticator socialProviders={['google']} components={{ Header: AuthHeader }}>
      {({ signOut }) => <Gallery signOut={signOut} />}
    </Authenticator>
  );
}
