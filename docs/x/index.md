---
layout: doc
title: uni-app x
---

<script setup>
import { onMounted } from 'vue'
import { useRouter, withBase } from 'vitepress'

const router = useRouter()

onMounted(() => {
  router.go(withBase('/x/guide/introduction.html'))
})
</script>

# uni-app x 文档

正在前往 [uni-app x 介绍](/x/guide/introduction)。
