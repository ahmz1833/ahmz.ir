import { useState } from 'react'
import reactLogo from '../assets/react.svg'
import viteLogo from '/vite.svg'
import '../App.css'

function Home() {
  const [count, setCount] = useState(0)

  return (
    <>
      <div>
        <a href="https://vite.dev" target="_blank">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://react.dev" target="_blank">
          <img src={reactLogo} className="logo react" alt="React logo" />
        </a>
      </div>
      <h1>Vite + React</h1>
      <div className="card">
        <button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </button>
        <p>
          Edit <code>src/App.tsx</code> and save to test HMR
        </p>
      </div>
      <p className="read-the-docs">
        Click on the Vite and React logos to learn more
      </p>
      <div style={{ marginTop: '2rem', padding: '1rem', border: '1px solid #646cff', borderRadius: '8px' }}>
        <h2>Available Services</h2>
        <p>
          <a href="/redirect" style={{ color: '#646cff', textDecoration: 'underline', fontWeight: 'bold' }}>
            Redirect Service (/redirect)
          </a>
        </p>
        <p style={{ fontSize: '0.9em', color: '#666' }}>
          This endpoint redirects to the flag service at 127.0.0.1:3333/flag
        </p>
      </div>
    </>
  )
}

export default Home
