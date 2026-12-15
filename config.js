/* 闲鱼管家 · 网页前端配置
 *
 * 这个文件是开源部署时唯一需要改动的地方。改完刷新页面即可生效，无需重新构建。
 *
 * ⚠️ 这份前端只连接「你自己部署的后端」，且必须同源。
 *    登录态使用 HttpOnly Cookie + SameSite=Lax，请求的 credentials 为 same-origin，
 *    后端 allow_credentials=False。因此把 apiBase 指向别人的线上服务（包括官方托管版）
 *    不会带上登录 Cookie，登录必然失败——这是有意设计，不支持也不允许这样的用法。
 *    正确做法：你自己跑后端，并把 web/ 挂载在 / 路径，浏览器访问你自己的后端地址。
 */
window.__XIANYU_CONFIG__ = {
  // 后端 API 前缀，只能指向你自己部署的后端。留空 = 同源 /api（推荐）。
  // 若你自行把前后端分域部署并改造了 CORS / Cookie，才填自己的绝对地址。
  // 不要填写任何第三方或官方线上服务地址——那种用法无效且不被允许。
  apiBase: '',

  // 在线体验地址：只是登录页上的一个跳转链接，让访客用浏览器直接访问「官方托管版」体验。
  // 它是给用户点开网页的，不是 API 地址，这份前端不会向它发任何请求。
  // 留空则不显示该入口。例如：demoUrl: 'https://demo.your-domain.com'
  demoUrl: '',

  // 购买 / 续费 的店铺地址。开源部署请改成你自己的店铺，或留空隐藏购买入口。
  shopUrl: 'https://shop.it100.ren',

  // 手机 App 下载地址。留空则设置页不展示默认占位链接。
  appDownloadUrl: ''
};

// 兼容旧版环境变量名（app.js 通过 window.__API_BASE__ 读取 API 前缀）
window.__API_BASE__ = window.__XIANYU_CONFIG__.apiBase;
