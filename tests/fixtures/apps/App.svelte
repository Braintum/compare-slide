<script>
  import { after, before } from './images';
  let position = $state(30);
  let shown = $state(true);
  // Spread, because Svelte warns about a colon in a written-out attribute name.
  const events = {
    'oncompare-slide:change': (e) => (position = e.detail.position),
  };
</script>

<div class="frame">
  {#if shown}
    <compare-slide {position} {...events}>
      <img {...before} />
      <img {...after} />
    </compare-slide>
  {/if}
  <output>{position}</output>
  <button onclick={() => (position = 90)}>set</button>
  <button onclick={() => (shown = !shown)}>toggle</button>
</div>
