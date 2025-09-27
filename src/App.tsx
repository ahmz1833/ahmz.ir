import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Home from './components/Home'
import './App.css'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        {/* /redirect is handled by server middleware for proper HTTP redirect */}
      </Routes>
    </Router>
  )
}

export default App
