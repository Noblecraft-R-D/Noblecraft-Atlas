// 航线图与选稿页共用同一枚方块。用三面的明暗区分朝向，细线只负责收边。
const silhouette='M0 -10 9 -5V5L0 10 -9 5V-5Z'
export const flightCube=`<g stroke-linejoin="round">
  <path fill="var(--cat)" d="${silhouette}"/>
  <path fill="#fff" opacity=".68" d="M0 -10 9 -5 0 0 -9 -5Z"/>
  <path fill="#0c2749" opacity=".33" d="M0 0 9 -5V5L0 10Z"/>
  <path fill="none" stroke="#102337" stroke-opacity=".42" stroke-width=".55" d="M-9 -5 0 0 9 -5M0 0V10"/>
  <path fill="none" stroke="#102337" stroke-width="1.15" d="${silhouette}"/>
</g>`
