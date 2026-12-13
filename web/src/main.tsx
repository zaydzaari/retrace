import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import './index.css'
import { Challenge } from './pages/Challenge'
import { Credits } from './pages/Credits'
import { Landing } from './pages/Landing'
import { Layout } from './pages/Layout'
import { Research } from './pages/Research'
import { Search } from './pages/Search'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<Layout />}>
          <Route path="/search" element={<Search />} />
          <Route path="/challenge" element={<Challenge />} />
          <Route path="/research" element={<Research />} />
          <Route path="/credits" element={<Credits />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
