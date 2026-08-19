import { myAd } from './spec'
import { resolve } from './resolver'
import { surfaces } from './surfaces'
import { ResolvedAd } from './render-dom'

function App() {
  // temporary. the real surface picker replaces this next step
  const { rects } = resolve(myAd, surfaces.mobilePortrait)

  return <ResolvedAd ad={myAd} rects={rects} surface={surfaces.mobilePortrait} />
}

export default App
