import { createApp, defineComponent, h, ref } from 'vue';
import { CompareSlide, type CompareSlideExposed } from 'compare-slide/vue';
import 'compare-slide/style.css';
import { after, before } from './images';

const App = defineComponent(() => {
  const position = ref(30);
  const reverse = ref<boolean | undefined>(true);
  const name = ref('one');
  const shown = ref(true);
  const slider = ref<CompareSlideExposed | null>(null);
  return () =>
    h('div', { class: 'frame' }, [
      shown.value &&
        h(CompareSlide, {
          ref: slider,
          before,
          after,
          class: name.value,
          reverse: reverse.value,
          position: position.value,
          'onUpdate:position': (value: number) => (position.value = value),
        }),
      h(CompareSlide, { 'data-testid': 'children', position: 20 }, () => [
        h('picture', [h('img', before)]),
        h('img', after),
      ]),
      h('output', position.value),
      h('button', { onClick: () => (reverse.value = undefined) }, 'unset reverse'),
      h('button', { onClick: () => (name.value = 'two') }, 'rename'),
      h('button', { onClick: () => slider.value?.instance?.setPosition(90) }, 'ref'),
      h('button', { onClick: () => (shown.value = !shown.value) }, 'toggle'),
    ]);
});

createApp(App).mount('#app');
