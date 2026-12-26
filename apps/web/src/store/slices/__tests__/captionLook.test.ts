import { describe, expect, it, beforeEach } from 'vitest';
import { isTextElement } from '@tmc/core';
import { useBoardStore } from '../../index';
import { useUIStore } from '../../useUIStore';

const board = () => useBoardStore.getState();
const texts = () => board().elements.filter(isTextElement);

describe('look of captions in the store', () => {
  beforeEach(() => {
    useUIStore.setState({ coachingProfile: { clubName: '', staff: [] } });
    board().newDocument();
  });

  it('starts a new project with the kept look and leaves open ones alone', () => {
    expect(board().document.captionStyle).toBeUndefined();
    useUIStore.setState({ coachingProfile: { clubName: '', staff: [], captionStyle: { color: '#75efd0', size: 'large' } } });
    expect(board().document.captionStyle).toBeUndefined();
    board().newDocument();
    expect(board().document.captionStyle).toEqual({ color: '#75efd0', size: 'large' });
  });

  it('changes the whole project in one step of Undo', () => {
    board().addBubble('note', 'Przewaga', { x: 300, y: 300 });
    const id = texts()[0].id;
    board().setCaptionLook(id, { color: '#ff7a6b' }, 'all');
    expect(board().document.captionStyle?.color).toBe('#ff7a6b');
    board().undo();
    expect(board().document.captionStyle?.color).toBeUndefined();
    expect(texts()).toHaveLength(1);
  });

  it('changes one text only', () => {
    board().addBubble('note', 'Raz', { x: 200, y: 200 });
    board().addBubble('note', 'Dwa', { x: 500, y: 400 });
    const [first, second] = texts();
    board().setCaptionLook(first.id, { color: '#ff7a6b' }, 'one');
    expect(texts()[0].look).toEqual({ color: '#ff7a6b' });
    expect(texts()[1].look).toBeUndefined();
    expect(second.look).toBeUndefined();
    expect(board().document.captionStyle?.color).toBeUndefined();
    board().undo();
    expect(texts()[0].look).toBeUndefined();
  });

  it('gives the caption of a step its own look and takes it back', () => {
    board().renameStep(0, 'Wyjście');
    board().setCaptionLook('title', { background: 'light' }, 'one');
    expect(board().document.steps[0].titleLook).toEqual({ background: 'light' });
    board().resetCaptionLooks();
    expect(board().document.steps[0].titleLook).toBeUndefined();
  });
});
