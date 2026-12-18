// @vitest-environment node
import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';

const read = (p) => readFileSync(p, 'utf8');

describe('performance hints', () => {
  it('loads list images lazily instead of with the page', () => {
    for (const file of ['src/pages/Exercises/ExerciseThumb.jsx', 'src/components/AvatarImage.jsx', 'src/pages/Photos/Photos.jsx']) {
      const src = read(file);
      expect(src, file).toContain('loading="lazy"');
      expect(src, file).toContain('decoding="async"');
    }
  });

  it('reserves the photo tile with a skeleton until the image is ready', () => {
    const src = read('src/pages/Photos/Photos.jsx');
    expect(src).toContain("import {SkeletonBlock} from '../../components/Skeleton';");
    expect(src).toContain('<SkeletonBlock />');
  });

  it('shows placeholder rows while the chat list loads, not an empty screen', () => {
    const src = read('src/pages/PrivateChat/PrivateChat.jsx');
    expect(src).toContain("import Skeleton from '../../components/Skeleton';");
    expect(src).toContain('<Skeleton rows={4}');
  });

  it('keeps the skeleton on the app tokens, with no new colours', () => {
    const css = read('src/components/skeleton.css');
    expect(css).toContain('rgba(var(--ink)');
    expect(css).toContain('var(--bg-deep-2)');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}/);
  });
});
