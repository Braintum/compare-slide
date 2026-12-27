import { mount } from 'svelte';
import { defineCompareSlideElement } from 'compare-slide/element';
import 'compare-slide/style.css';
import App from './App.svelte';

defineCompareSlideElement();
mount(App, { target: document.getElementById('app')! });
