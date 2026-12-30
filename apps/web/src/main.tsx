import { createRoot } from 'react-dom/client'
import { App } from './App'
import { loadFirmware } from './workbench/firmware'

const root = createRoot(document.getElementById('root')!)
void loadFirmware().then((fw) => root.render(<App fw={fw} />))
