export interface AlbumMedia {
  path: string
  type: 'image' | 'video'
  size: number
  thumb?: string
  duration?: number
}

export declare function chooseAlbumMedia(count: number): Promise<AlbumMedia[]>
