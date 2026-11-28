import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { store } from './state/store'
import Router from './Router'
import './app.css'

createRoot(document.getElementById('root')).render(<Provider store={store}><BrowserRouter><Router /></BrowserRouter></Provider>)
