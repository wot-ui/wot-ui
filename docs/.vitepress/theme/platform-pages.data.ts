import { createContentLoader } from 'vitepress'

export declare const data: string[]

export default createContentLoader(
  ['{guide,component}/**/*.md', 'x/{guide,component}/**/*.md', 'en-US/{guide,component}/**/*.md', 'en-US/x/{guide,component}/**/*.md'],
  {
    transform(pages) {
      const urls = new Set(pages.map(({ url }) => url))
      return [...urls].filter((url) => {
        const xUrl = url.startsWith('/en-US/') ? url.replace('/en-US/', '/en-US/x/') : '/x' + url
        return urls.has(xUrl)
      })
    }
  }
)
