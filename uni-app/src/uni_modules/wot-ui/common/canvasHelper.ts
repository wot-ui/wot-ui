/**
 * 适配 canvas 2d 上下文
 * @param ctx canvas 2d 上下文
 * @returns
 */
export function canvas2dAdapter(ctx: CanvasRenderingContext2D): UniApp.CanvasContext {
  return Object.assign(ctx, {
    setFillStyle(color: string | CanvasGradient) {
      ctx.fillStyle = color
    },
    setStrokeStyle(color: string | CanvasGradient | CanvasPattern) {
      ctx.strokeStyle = color
    },
    setLineWidth(lineWidth: number) {
      ctx.lineWidth = lineWidth
    },
    setLineCap(lineCap: 'butt' | 'round' | 'square') {
      ctx.lineCap = lineCap
    },

    setFontSize(font: string) {
      ctx.font = font
    },
    setGlobalAlpha(alpha: number) {
      ctx.globalAlpha = alpha
    },
    setLineJoin(lineJoin: 'bevel' | 'round' | 'miter') {
      ctx.lineJoin = lineJoin
    },
    setTextAlign(align: 'left' | 'center' | 'right') {
      ctx.textAlign = align
    },
    setMiterLimit(miterLimit: number) {
      ctx.miterLimit = miterLimit
    },
    setShadow(offsetX: number, offsetY: number, blur: number, color: string) {
      ctx.shadowOffsetX = offsetX
      ctx.shadowOffsetY = offsetY
      ctx.shadowBlur = blur
      ctx.shadowColor = color
    },
    setTextBaseline(textBaseline: 'top' | 'bottom' | 'middle') {
      ctx.textBaseline = textBaseline
    },
    createCircularGradient() {},
    draw() {},
    addColorStop() {}
  }) as unknown as UniApp.CanvasContext
}

// #ifdef H5
/**
 * uni-app 在隐藏容器内可能将原生画布初始化为 0 × 0。
 * 等实际像素尺寸恢复后再绘制，避免只等到外层元素可见时画布仍为空。
 */
export function createCanvasSizeWaiter(getRoot: () => HTMLElement | null | undefined) {
  let cancel: (() => void) | undefined

  function getZeroSizeCanvas() {
    const canvas = getRoot()?.querySelector?.('canvas')
    return canvas && (!canvas.width || !canvas.height) ? canvas : null
  }

  function wait() {
    cancel?.()
    const canvas = getZeroSizeCanvas()
    if (!canvas) return

    return new Promise<boolean>((resolve) => {
      const observer = new MutationObserver(() => {
        if (canvas.width && canvas.height) finish(true)
      })
      function finish(ready: boolean) {
        observer.disconnect()
        cancel = undefined
        resolve(ready)
      }
      cancel = () => finish(false)
      observer.observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] })
    })
  }

  // 只限制本次导出的等待时间。隐藏多久由业务决定，恢复可见时仍需完成绘制。
  function waitForExport(task: Promise<void>, startedAt: number) {
    const remaining = Math.max(0, 5000 - (Date.now() - startedAt))
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        // 重绘切换任务时旧观察器可能刚被取消，仍需按实际画布尺寸判断。
        if (cancel || getZeroSizeCanvas()) reject(new Error('Canvas size timed out'))
      }, remaining)
      task.then(resolve, reject).finally(() => clearTimeout(timer))
    })
  }

  return { wait, waitForExport, cancel: () => cancel?.() }
}
// #endif

// #ifdef MP-WEIXIN
/** 微信异步挂载时节点可能尚未就绪，限制重查次数并忽略过期回调。 */
export function createWechatCanvasQuery() {
  let cancel: (() => void) | undefined

  function query(scope: unknown, id: string) {
    cancel?.()
    return new Promise<WechatMiniprogram.Canvas | null>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout>
      function stop() {
        clearTimeout(timer)
        cancel = undefined
        resolve(null)
      }
      cancel = stop

      function select(retry: boolean) {
        let expired = false
        function missing() {
          expired = true
          clearTimeout(timer)
          if (retry) timer = setTimeout(() => select(false), 16)
          else stop()
        }
        timer = setTimeout(missing, 2500)
        try {
          const query = uni.createSelectorQuery()
          const scoped = scope && query.in ? query.in(scope) : query
          scoped
            .select(`#${id}`)
            .node((res) => {
              if (expired || cancel !== stop) return
              if (!res?.node) return missing()
              clearTimeout(timer)
              cancel = undefined
              resolve(res.node as WechatMiniprogram.Canvas)
            })
            .exec()
        } catch (error) {
          clearTimeout(timer)
          cancel = undefined
          reject(error)
        }
      }
      select(true)
    })
  }

  return { query, cancel: () => cancel?.() }
}
// #endif
