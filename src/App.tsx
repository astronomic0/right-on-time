import { UpdateButton } from './UpdateButton';

export function App() {
  return (
    <>
      <div className="drag" />
      <main>
        <h1>
          Right on
          <br />
          Time
        </h1>
      </main>
      <footer>
        <span>v{__APP_VERSION__}</span>
        <UpdateButton />
      </footer>
    </>
  );
}
