/**
 * Draws one moment of the animation in 2.5D on a canvas. The same drawing is
 * used for the show on the screen and for every frame of the video, so it
 * depends only on the time, never on the frame before.
 */

import { ballRimWidth, drawBall, drawPointer, pitchGoals, playerColors, type PitchGoal, type TeamColors } from '@tmc/board';
import {
  armShape,
  drawMonoBody,
  KEEPER_RING,
  mixColor,
  MONO_INK,
  monoLook,
  NUMBER_PLATE,
  ballSpin,
  belongsToOneStep,
  boardFontSize,
  BOARD_FONT_STACK,
  CAPTION_FONT_STACK,
  coachColors,
  MAX_TITLE_FACTOR,
  textLook,
  bubblePointer,
  colorOnPitch,
  hasPosition,
  isArrowElement,
  isBallElement,
  isDrawingElement,
  isEquipmentElement,
  isLightPitch,
  isPlayerElement,
  isTextElement,
  isZoneElement,
  labelOffset,
  placeLabels,
  type LabelSide,
  type BallElement,
  type BallSpin,
  type BoardElement,
  type CaptionLookOverride,
  type CaptionStyle,
  type PitchConfig,
  type PitchSettings,
  type PlayerElement,
  type PlayerOutline,
  type PlayerOrientationSettings,
  type Position,
  type TeamSettings,
  type TextElement,
  type ZoneElement,
} from '@tmc/core';
import {
  arrivingElements,
  changesLook,
  elementMotion,
  facingMotion,
  gazeMotion,
  interpolateLook,
  interpolateZone,
  passMotion,
  type PassMotion,
} from '../hooks/useAnimationInterpolation';
import { easeInOutCubic } from '../hooks/useAnimationPlayback';
import { arrowShape } from './arrowShape';
import { bodyOutline, flatOutline } from './bodyOutline';
import { bestTilt, createCamera, DEFAULT_MARGIN, isTurned, type Camera, type Frame, type ScreenPoint } from './camera';
import { drawArrow } from './drawArrow';
import { drawEquipment, drawGoal } from './drawEquipment';
import { drawMark, MARK_LENGTH, markSize, markWidth } from './drawMark';
import { fillTall, frameOf, hullOf, wholeFrame } from './framing';
import { shade } from './shade';
import type { StageAssets } from './StageSource';
import { dimAround, dimmings, zonePoints } from './spotlight';
import { buildTimeline, INTRO_MS, type Moment, type Timeline } from './timeline';

export interface ShowStep {
  elements: BoardElement[];
  title?: string;
  outline?: readonly string[];
  outlines?: readonly PlayerOutline[];
  titleLook?: CaptionLookOverride;
  /** Own time (s) of the move into this step. */
  moveSeconds?: number;
}

export interface Show {
  steps: ShowStep[];
  pitchConfig: PitchConfig;
  pitchSettings: PitchSettings;
  teamSettings?: TeamSettings;
  orientation?: PlayerOrientationSettings;
  /** Players without a direction watch the ball and face their run. */
  autoFacing: boolean;
  stepDuration: number;
  captionStyle?: CaptionStyle;
  /** The TMC Studio mark in the corner. */
  mark: boolean;
  /** A black-and-white file: players are told apart by fill and edge. */
  mono?: boolean;
}

interface DrawOptions {
  /** Tilt the camera in the first moments. */
  intro?: boolean;
  /** Seen from straight above, as on the board. */
  flat?: boolean;
}

interface CaptionBand {
  x: number;
  /** Middle of the letters. */
  y: number;
  align: CanvasTextAlign;
  maxWidth: number;
}

interface Actor {
  element: BoardElement;
  motion: (progress: number) => { x: number; y: number; opacity: number };
  facing?: (progress: number) => number;
  gaze?: (progress: number) => number;
  pass: PassMotion | null;
  reshapes: boolean;
  colors?: TeamColors;
}

const PLAYER_RADIUS = 18;
/** In perspective the far players shrink, so all are drawn a little bigger. */
const PLAYER_SIZE = 1.14;
const BALL_RADIUS = 11;
const VISION_REACH = 6;
const GOAL_HEIGHT = 0.38;
/** Smallest letters in a file, as a share of its shorter side: 30, 19, 13 and 15 px of a 540 px GIF. */
const FILE_CAPTION = 0.056;
const FILE_TEXT = 0.036;
const FILE_NAME = 0.024;
const FILE_NUMBER = 15 / 540;
/** The plate of the caption, in sizes of its letters. */
const PLATE = { height: 1.45, pad: 0.45, bar: 0.24, slant: 0.24 };
const TRAIL_MS = 0.2;
const TEAM_OUTLINE = { stroke: '#ffffff', fill: '#75efd0' };
/** How high the walls of a zone stand, in board pixels. */
const WALL_HEIGHT = 15;
/** Bubbles stay readable on a small screen, where the board itself gets small. */
const MIN_BUBBLE_TEXT = 13;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export class ShowRenderer {
  readonly timeline: Timeline;
  private readonly exercise: Frame;
  private readonly whole: Frame;
  private closeUp = false;
  private filed = false;
  private frame: Frame;
  private turned = false;
  private readonly goals: PitchGoal[];
  private readonly actors: Actor[][];
  private width = 0;
  private height = 0;
  private ratio = 1;
  private tilt = 0;
  private margin = DEFAULT_MARGIN;
  private camera!: Camera;
  private texture: { region: Frame; ratio: number; pitch: HTMLCanvasElement; markings: Map<string, HTMLCanvasElement> } | null = null;
  /** The ground in perspective, ready to copy while the camera stands still. */
  private ground: HTMLCanvasElement | null = null;
  private markings = new Map<string, HTMLCanvasElement>();
  private blend: HTMLCanvasElement | null = null;
  /** Sides of the names in each step, chosen with the camera standing still. */
  private readonly sides = new Map<string, Map<string, LabelSide>>();
  /** May change while the show is open. */
  captionStyle?: CaptionStyle;

  constructor(
    private readonly show: Show,
    private readonly assets: StageAssets,
  ) {
    const { steps, pitchConfig, pitchSettings, teamSettings, autoFacing } = show;
    this.captionStyle = show.captionStyle;
    this.exercise = frameOf(steps, pitchConfig);
    this.whole = wholeFrame(steps, pitchConfig);
    this.frame = this.whole;
    this.goals = pitchGoals(pitchConfig, pitchSettings);
    this.timeline = buildTimeline(
      steps.map((step) => ({
        elements: step.elements,
        emphasized: !!step.title || !!step.outline?.length || !!step.outlines?.length || step.elements.some(belongsToOneStep),
        letters: step.elements.reduce((sum, e) => sum + (isTextElement(e) && e.bubble ? e.content.length : 0), 0),
      })),
      show.stepDuration,
    );
    this.actors = steps.map(({ elements }, i) => {
      const next = steps[i + 1]?.elements ?? null;
      return [...elements, ...arrivingElements(elements, next)].map((element) => ({
        element,
        motion: elementMotion(element, elements, next),
        facing: isPlayerElement(element) ? facingMotion(element, elements, next, autoFacing) : undefined,
        gaze: isPlayerElement(element) ? gazeMotion(element, next, show.orientation) : undefined,
        pass: passMotion(element, elements, next),
        reshapes: changesLook(element, next),
        colors: isPlayerElement(element) ? playerColors(element, teamSettings) : undefined,
      }));
    });
  }

  /** Black on white, for paper: no shadows and no evening light. */
  private get printed(): boolean {
    return isLightPitch(this.show.pitchSettings.primaryColor);
  }

  /** False when the action fills the pitch and there is nothing to come closer to. */
  get hasCloseUp(): boolean {
    const near = this.exercise, all = this.whole;
    return near.x1 - near.x0 < (all.x1 - all.x0) * 0.95 || near.y1 - near.y0 < (all.y1 - all.y0) * 0.95;
  }

  /** Show only the part of the pitch with the action; the next `resize` applies it. */
  setCloseUp(closeUp: boolean): void {
    if (closeUp === this.closeUp) return;
    this.closeUp = closeUp;
    this.width = 0;
  }

  /**
   * Frame the picture as a file: the pitch above, and a band under it for the
   * caption and the mark, so that nothing lies on the lines. Applied by `resize`.
   */
  setFiled(filed: boolean): void {
    if (filed === this.filed) return;
    this.filed = filed;
    this.width = 0;
  }

  /** Size of the picture in CSS pixels; `ratio` = canvas pixels per CSS pixel. */
  resize(width: number, height: number, ratio: number): void {
    const same = width === this.width && height === this.height && ratio === this.ratio;
    this.width = width;
    this.height = height;
    this.ratio = ratio;
    const bottom = this.filed ? this.bandHeight().all : DEFAULT_MARGIN.bottom + this.captionRoom();
    if (same && bottom === this.margin.bottom) return;
    this.margin = this.filed ? { top: 10, side: 10, bottom } : { ...DEFAULT_MARGIN, bottom };
    const shown = this.closeUp ? this.exercise : this.whole;
    if (this.filed) {
      // The shape of a file follows the pitch, so it is never turned. A tall file
      // is filled with a camera that looks more from above.
      this.turned = false;
      this.frame = shown;
      const tall = height > width * 1.05;
      this.tilt = bestTilt(shown, width, height, false, { ...this.margin, bottom: bottom + DEFAULT_MARGIN.bottom },
        tall ? { least: 0.3, share: 0.84 } : undefined);
    } else {
      // A pitch the coach has already stood upright stays upright.
      this.turned = this.show.pitchSettings.orientation !== 'portrait' && isTurned(shown, width, height);
      this.frame = this.turned ? shown : fillTall(shown, this.show.pitchConfig, width, height - this.captionRoom());
      this.tilt = bestTilt(this.frame, width, height, this.turned, this.margin);
    }
    this.texture = null;
    this.sides.clear();
    this.forgetGround();
  }

  /** Room under the pitch for the captions, where they would cover the players in the middle. */
  private captionRoom(): number {
    if (!this.show.steps.some(({ title }) => title)) return 0;
    if (this.isWide() && !this.standsUpright()) return 0;
    return this.captionSize() * PLATE.height + this.captionLift();
  }

  /** A tall file has the mark under the caption; a wide one has both in one line. */
  private bandHeight(): { caption: number; mark: number; all: number } {
    const short = Math.min(this.width, this.height);
    const titled = this.show.steps.some(({ title }) => title);
    const marked = this.show.mark;
    if (this.height > this.width * 1.05) {
      const caption = titled ? short * 0.09 : 0;
      const mark = marked ? short * 0.068 : 0;
      return { caption, mark, all: caption + mark };
    }
    const all = short * (titled ? 0.094 : marked ? 0.068 : 0);
    return { caption: all, mark: all, all };
  }

  /** Where the caption and the mark stand in a file, measured from the pitch lines. */
  private fileBand(ctx: CanvasRenderingContext2D, flat: boolean) {
    const { width, height, frame, margin } = this;
    const { padding, width: long, height: across } = this.show.pitchConfig;
    // Seen by the camera at rest, so the words stand still while it tilts in.
    const rest = createCamera({ frame, width, height, tilt: flat ? 0 : this.tilt, turned: false, margin });
    const size = markSize(width, height);
    const edge = size * 0.6;
    const left = Math.max(edge, rest.project(padding, padding + across).x);
    const right = Math.min(width - edge, rest.project(padding + long, padding + across).x);
    const foot = Math.min(height - margin.bottom, rest.project(padding, frame.y1).y);
    const room = this.bandHeight();
    const own = this.show.mark ? markWidth(ctx, size) : 0;
    const tall = height > width * 1.05;
    const align = this.captionStyle?.align ?? (tall ? 'center' : 'left');
    const maxWidth = tall ? width * 0.92 : right - left - (own ? own + size : 0);
    const x = tall
      ? align === 'left' ? left : align === 'right' ? right : width / 2
      : align === 'left' ? left : align === 'right' ? left + maxWidth : left + maxWidth / 2;
    return {
      caption: { x, y: foot + room.caption / 2, align, maxWidth },
      mark: tall
        ? { x: left, y: foot + room.caption + room.mark / 2 }
        : { x: Math.max(0, right - own), y: foot + room.mark / 2 },
    };
  }

  /** A pitch that is higher than wide, so the goal and its keeper are above the captions. */
  private standsUpright(): boolean {
    const { width, height } = this.show.pitchConfig;
    return height > width;
  }

  /** A small screen: the mark takes so much of the width that a caption has no room beside it. */
  private markCrowds(): boolean {
    return markSize(this.width, this.height) * (MARK_LENGTH + 1.6) > this.width * 0.35;
  }

  /** Under the letters: the lower left corner belongs to the mark, and a narrow screen has no room beside it. */
  private captionLift(): number {
    const mark = markSize(this.width, this.height);
    return this.show.mark && (!this.isWide() || this.captionStyle?.align === 'left' || this.markCrowds()) ? mark * 2.9 : mark;
  }

  private isWide(): boolean {
    return this.width > this.height * 1.05;
  }

  private captionSize(): number {
    return Math.min(this.width * 0.085, this.height * (this.isWide() && this.standsUpright() ? 0.06 : 0.09));
  }

  private forgetGround(): void {
    this.ground = null;
    this.markings.clear();
  }

  draw(ctx: CanvasRenderingContext2D, ms: number, { intro = true, flat = false }: DrawOptions = {}): Moment {
    const moment = this.timeline.at(ms);
    const { width, height, ratio } = this;
    const arrival = flat ? 0 : intro ? easeInOutCubic(clamp01(ms / INTRO_MS)) : 1;
    const tilt = this.tilt * arrival;
    if (!this.camera || this.camera.tilt !== tilt || !this.ground) {
      this.camera = createCamera({ frame: this.frame, width, height, tilt, turned: this.turned, margin: this.margin });
      this.forgetGround();
    }
    const moving = !flat && arrival < 1;
    this.ground ??= this.warpGround(moving);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.ground, 0, 0);
    this.drawMarkings(ctx, moment, moving, flat);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const { index, progress } = moment;
    const actors = this.actors[index];
    const next = this.show.steps[index + 1]?.elements ?? null;
    const walls: { y: number; draw: () => void }[] = [];
    for (const actor of actors) if (isZoneElement(actor.element)) walls.push(...this.drawZone(ctx, actor, next, progress, flat));
    this.drawOutlines(ctx, index, index, progress, moment.emphasis);
    if (next) this.drawOutlines(ctx, index + 1, index, progress, moment.nextEmphasis);
    if (moment.time > 0) this.drawTrails(ctx, actors, moment.time);

    const standing: { y: number; draw: () => void }[] = walls;
    const names: (() => void)[] = [];
    const above: (() => void)[] = [];
    const vision: (() => void)[] = [];
    for (const actor of actors) {
      const { element } = actor;
      if (isZoneElement(element) || isArrowElement(element) || isDrawingElement(element) || !hasPosition(element)) continue;
      const moved = actor.motion(progress);
      if (moved.opacity <= 0.01) continue;
      const place = { x: element.position.x + moved.x, y: element.position.y + moved.y };
      const at = this.camera.project(place.x, place.y);
      if (isPlayerElement(element)) {
        const player = actor.reshapes ? interpolateLook(element, next, progress) : element;
        const facing = actor.facing?.(progress) ?? 0;
        const alpha = moved.opacity * (player.opacity ?? 1);
        if (this.seesVision(player)) vision.push(() => this.drawVision(ctx, player, place, facing + (actor.gaze?.(progress) ?? 0), actor.colors!, alpha));
        standing.push({ y: at.y, draw: () => this.drawPlayer(ctx, player, at, facing, actor.colors!, alpha) });
        if (player.label && player.showLabel === true) names.push(() => this.drawName(ctx, player, at, actor.colors!, alpha, moment, flat));
      } else if (isBallElement(element) && element.variant !== 'cluster') {
        const ball = actor.reshapes ? interpolateLook(element, next, progress) : element;
        const lift = this.ballLift(actor, progress);
        const spin = this.ballRoll(element, next, place);
        // The ball belongs in front of the player who has it.
        standing.push({ y: at.y + 3 * at.scale, draw: () => this.drawBall(ctx, ball, place, lift, moved.opacity, spin) });
      } else {
        const look = actor.reshapes ? interpolateLook(element, next, progress) : element;
        const draw = () => this.drawSprite(ctx, element, look, place, moved.opacity, flat);
        if (isTextElement(element) && element.bubble) above.push(() => this.drawBubble(ctx, element, at, moment, actors));
        else if (isTextElement(element)) above.push(draw);
        else standing.push({ y: at.y, draw });
      }
    }
    for (const goal of this.goals) {
      const at = this.camera.project(goal.center.x, goal.center.y);
      standing.push({ y: at.y, draw: () => drawGoal(ctx, this.camera, {
        center: goal.center,
        out: goal.out,
        mouth: goal.mouthWidth,
        tall: goal.mouthWidth * GOAL_HEIGHT,
        deep: goal.mouthWidth * 0.26,
        color: this.show.pitchSettings.lineColor,
      }) });
    }
    vision.forEach((draw) => draw());
    standing.sort((a, b) => a.y - b.y).forEach(({ draw }) => draw());
    // Names lie above all pieces, so nobody standing close covers them.
    names.forEach((draw) => draw());
    for (const { areas, strength } of dimmings(this.show.steps[index].elements, next, progress, moment.emphasis, moment.nextEmphasis)) {
      const seen = areas.map((area) => area.map((p) => this.camera.project(p.x, p.y)));
      dimAround(ctx, seen, { x: 0, y: 0, width, height }, strength);
    }
    above.forEach((draw) => draw());

    const band = this.filed ? this.fileBand(ctx, flat) : undefined;
    this.drawTitles(ctx, moment, band?.caption);
    if (this.show.mark) drawMark(ctx, width, height, isLightPitch(this.show.pitchSettings.primaryColor), band?.mark);
    return moment;
  }

  // ---- ground ---------------------------------------------------------------

  private sources() {
    if (this.texture) return this.texture;
    const { frame, width, height } = this;
    const { pitchConfig } = this.show;
    // The tilted camera sees some grass beside the framed area, too.
    const roomX = (frame.x1 - frame.x0) * 0.6;
    const roomY = (frame.y1 - frame.y0) * 0.6;
    const region = {
      x0: Math.floor(Math.max(0, frame.x0 - roomX)),
      y0: Math.floor(Math.max(0, frame.y0 - roomY)),
      x1: Math.ceil(Math.min(pitchConfig.width + 2 * pitchConfig.padding, frame.x1 + roomX)),
      y1: Math.ceil(Math.min(pitchConfig.height + 2 * pitchConfig.padding, frame.y1 + roomY)),
    };
    const flat = createCamera({ frame, width, height, tilt: 0, turned: this.turned, margin: this.margin }).project(0, 0).scale;
    const area = (region.x1 - region.x0) * (region.y1 - region.y0);
    const ratio = Math.min(flat * this.ratio * 1.25, Math.sqrt(6_000_000 / area));
    this.texture = { region, ratio, pitch: this.upright(this.assets.pitch(region, ratio)), markings: new Map() };
    return this.texture;
  }

  /** For a turned camera the board is turned first, so that rows stay rows. */
  private upright(source: HTMLCanvasElement): HTMLCanvasElement {
    if (!this.camera.turned || source.width === 0) return source;
    const turned = document.createElement('canvas');
    turned.width = source.height;
    turned.height = source.width;
    const ctx = turned.getContext('2d')!;
    ctx.setTransform(0, -1, 1, 0, 0, source.width);
    ctx.drawImage(source, 0, 0);
    return turned;
  }

  private screenCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(this.width * this.ratio);
    canvas.height = Math.round(this.height * this.ratio);
    return canvas;
  }

  /** Every row of the screen shows one straight line of the board, so copying rows is exact. */
  private warp(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, coarse: boolean): void {
    if (source.width === 0 || source.height === 0) return;
    const { region, ratio: sourceRatio } = this.sources();
    const { camera, ratio } = this;
    const step = coarse ? 3 : 1;
    const rows = ctx.canvas.height;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const line = (row: number) => {
      const seen = camera.row(row / ratio);
      if (!seen) return null;
      const from = camera.turned ? region.x1 - seen.along : seen.along - region.y0;
      return { y: from * sourceRatio, scale: seen.scale };
    };
    for (let row = 0; row < rows; row += step) {
      const top = line(row);
      const bottom = line(row + step);
      if (!top || !bottom || bottom.y <= 0 || top.y >= source.height) continue;
      const y0 = Math.max(0, top.y);
      const y1 = Math.min(source.height, bottom.y);
      const scale = (top.scale + bottom.scale) / 2;
      const left = (camera.rowStart(scale) + (camera.turned ? region.y0 : region.x0) * scale) * ratio;
      ctx.drawImage(source, 0, y0, source.width, Math.max(0.01, y1 - y0), left, row, (source.width / sourceRatio) * scale * ratio, step);
    }
  }

  private warpGround(coarse: boolean): HTMLCanvasElement {
    const canvas = this.screenCanvas();
    const ctx = canvas.getContext('2d')!;
    this.drawGrass(ctx);
    this.warp(ctx, this.sources().pitch, coarse);
    // Evening light: the far end is a little darker, the middle a little brighter.
    const depth = this.printed ? 0 : Math.sin(this.camera.tilt);
    const haze = ctx.createLinearGradient(0, 0, 0, canvas.height);
    haze.addColorStop(0, `rgba(6,20,24,${0.42 * depth})`);
    haze.addColorStop(0.38, `rgba(6,20,24,${0.04 * depth})`);
    haze.addColorStop(1, `rgba(6,20,24,${0.12 * depth})`);
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
  }

  /** Grass as far as the camera sees, with the stripes of the pitch going on past its edge. */
  private drawGrass(ctx: CanvasRenderingContext2D): void {
    const { camera, width, height, ratio } = this;
    const { pitchSettings, pitchConfig } = this.show;
    ctx.fillStyle = pitchSettings.primaryColor;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const rows = [camera.row(0), camera.row(height)];
    if (!pitchSettings.showStripes || !rows[0] || !rows[1]) return;
    const across = rows.flatMap((row) => [0, width].map((x) => (x - camera.rowStart(row!.scale)) / row!.scale));
    const along = rows.map((row) => row!.along);
    const [xs, ys] = camera.turned ? [along, across] : [across, along];
    const seen = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    // As on the board: ten stripes along the pitch, starting with the stripe colour.
    const lying = pitchSettings.orientation !== 'portrait';
    const stripe = (lying ? pitchConfig.width : pitchConfig.height) / 10;
    const [from, to] = lying ? [seen.x0, seen.x1] : [seen.y0, seen.y1];
    ctx.save();
    ctx.scale(ratio, ratio);
    ctx.fillStyle = pitchSettings.stripeColor;
    for (let i = Math.floor((from - pitchConfig.padding) / stripe / 2) * 2; pitchConfig.padding + i * stripe < to; i += 2) {
      const a = Math.max(from, pitchConfig.padding + i * stripe);
      const b = Math.min(to, pitchConfig.padding + (i + 1) * stripe);
      if (b <= a) continue;
      const { x0, x1, y0, y1 } = lying ? { ...seen, x0: a, x1: b } : { ...seen, y0: a, y1: b };
      this.trace(ctx, [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }], true);
      ctx.fill();
    }
    ctx.restore();
  }

  /** From above, arrows look as on the board; in 2.5D they are raised from the grass. */
  private stepMarkings(step: number, coarse: boolean, flat: boolean): HTMLCanvasElement | null {
    const elements = this.show.steps[step]?.elements ?? [];
    const arrows = elements.filter(isArrowElement);
    const onGrass = elements.some(isDrawingElement) || (flat && arrows.length > 0);
    if (!onGrass && arrows.length === 0) return null;
    const key = `${step}${flat ? ' flat' : ''}`;
    const ready = this.markings.get(key);
    if (ready) return ready;
    const canvas = this.screenCanvas();
    const ctx = canvas.getContext('2d')!;
    if (onGrass) {
      const textures = this.sources();
      let source = textures.markings.get(key);
      if (!source) {
        source = this.upright(this.assets.markings(step, textures.region, textures.ratio, flat));
        // Two steps are on the screen at most; more would fill the memory of a phone.
        if (textures.markings.size > 1) textures.markings.delete(textures.markings.keys().next().value!);
        textures.markings.set(key, source);
      }
      this.warp(ctx, source, coarse);
    }
    if (!flat) {
      ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
      for (const arrow of arrows) {
        const shape = arrowShape(arrow, elements, this.show.pitchSettings.primaryColor, PLAYER_SIZE);
        if (shape) drawArrow(ctx, this.camera, shape, BOARD_FONT_STACK, !this.printed);
      }
    }
    if (this.markings.size > 1) this.markings.delete(this.markings.keys().next().value!);
    this.markings.set(key, canvas);
    return canvas;
  }

  /** Arrows and drawings of this step turn into those of the next one. */
  private drawMarkings(ctx: CanvasRenderingContext2D, { index, time }: Moment, coarse: boolean, flat: boolean): void {
    const now = this.stepMarkings(index, coarse, flat);
    const share = clamp01((time - 0.15) / 0.5);
    const next = coarse || time === 0 ? null : this.stepMarkings(index + 1, coarse, flat);
    if (share === 0 || (!now && !next)) {
      if (now) ctx.drawImage(now, 0, 0);
      return;
    }
    // Added up on a canvas of their own, so an arrow in both steps does not flicker.
    this.blend ??= this.screenCanvas();
    if (this.blend.width !== ctx.canvas.width || this.blend.height !== ctx.canvas.height) this.blend = this.screenCanvas();
    const blend = this.blend.getContext('2d')!;
    blend.globalCompositeOperation = 'source-over';
    blend.clearRect(0, 0, this.blend.width, this.blend.height);
    blend.globalCompositeOperation = 'lighter';
    if (now) { blend.globalAlpha = 1 - share; blend.drawImage(now, 0, 0); }
    if (next) { blend.globalAlpha = share; blend.drawImage(next, 0, 0); }
    blend.globalAlpha = 1;
    ctx.drawImage(this.blend, 0, 0);
  }

  private trace(ctx: CanvasRenderingContext2D, points: readonly Position[], closed: boolean): void {
    ctx.beginPath();
    points.forEach((point, i) => {
      const { x, y } = this.camera.project(point.x, point.y);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    if (closed) ctx.closePath();
  }

  /**
   * The ground of a zone. In 2.5D it has a low wall around it, returned in
   * pieces so that players stand between the far and the near side.
   */
  private drawZone(ctx: CanvasRenderingContext2D, actor: Actor, next: BoardElement[] | null, progress: number, flat: boolean): { y: number; draw: () => void }[] {
    const { opacity } = actor.motion(progress);
    if (opacity <= 0.01) return [];
    const element = actor.element as ZoneElement;
    const zone = progress === 0 ? element : {
      ...interpolateLook(element, next, progress),
      ...interpolateZone(next, element.id, element.position, element.width, element.height, progress),
    };
    const { position: { x, y }, width, height } = zone;
    const points = zonePoints(zone);
    const line = (zone.borderWidth ?? 3) * this.camera.project(x + width / 2, y + height / 2).scale;
    const edge = zone.borderColor || shade(zone.fillColor, -0.3);
    // A spotlight is light on the grass, not a thing that stands on it.
    const standing = !flat && !zone.spotlight && this.camera.tilt > 0 && points.length > 2;
    ctx.save();
    this.trace(ctx, points, true);
    ctx.globalAlpha = opacity * zone.opacity;
    ctx.fillStyle = zone.fillColor;
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = edge;
    if (standing) {
      ctx.globalAlpha = opacity * 0.45;
      ctx.lineWidth = Math.max(1, line * 0.5);
      ctx.stroke();
    } else if (zone.borderStyle !== 'none') {
      ctx.globalAlpha = opacity;
      ctx.lineWidth = line;
      if (zone.borderStyle === 'dashed') ctx.setLineDash([line * 2, line]);
      ctx.stroke();
    }
    ctx.restore();
    if (!standing) return [];

    return points.map((from, i) => {
      const to = points[(i + 1) % points.length];
      const low = [this.camera.project(from.x, from.y), this.camera.project(to.x, to.y)];
      const high = [this.camera.project(from.x, from.y, WALL_HEIGHT), this.camera.project(to.x, to.y, WALL_HEIGHT)];
      return {
        y: (low[0].y + low[1].y) / 2,
        draw: () => {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(low[0].x, low[0].y);
          ctx.lineTo(low[1].x, low[1].y);
          ctx.lineTo(high[1].x, high[1].y);
          ctx.lineTo(high[0].x, high[0].y);
          ctx.closePath();
          ctx.globalAlpha = opacity * Math.max(0.24, zone.opacity);
          ctx.fillStyle = zone.fillColor;
          ctx.fill();
          ctx.globalAlpha = opacity * 0.95;
          ctx.beginPath();
          ctx.moveTo(high[0].x, high[0].y);
          ctx.lineTo(high[1].x, high[1].y);
          ctx.strokeStyle = edge;
          ctx.lineWidth = Math.max(1.5, line * 0.8);
          ctx.lineCap = 'round';
          if (zone.borderStyle === 'dashed') ctx.setLineDash([line * 2, line]);
          ctx.stroke();
          ctx.restore();
        },
      };
    });
  }

  /** The shapes of step `step`, following the players in the move from step `index`. */
  private drawOutlines(ctx: CanvasRenderingContext2D, step: number, index: number, progress: number, visible: number): void {
    const { outline, outlines } = this.show.steps[step] ?? {};
    if (outline) this.drawOutline(ctx, outline, this.printed ? { stroke: '#000000', fill: '#000000' } : TEAM_OUTLINE, index, progress, visible);
    for (const { players, color } of outlines ?? []) this.drawOutline(ctx, players, { stroke: color, fill: color }, index, progress, visible);
  }

  private drawOutline(
    ctx: CanvasRenderingContext2D,
    ids: readonly string[],
    { stroke, fill }: { stroke: string; fill: string },
    index: number,
    progress: number,
    visible: number,
  ): void {
    if (visible <= 0) return;
    const places = this.actors[index].flatMap(({ element, motion }) => {
      if (!isPlayerElement(element) || !ids.includes(element.id)) return [];
      const { x, y } = motion(progress);
      return [{ x: element.position.x + x, y: element.position.y + y }];
    });
    if (places.length < 2) return;
    const hull = places.length === 2 ? places : hullOf(places);
    const corners = hull.map((p) => this.camera.project(p.x, p.y));
    const length = corners.reduce((sum, p, i) => {
      const q = corners[(i + 1) % corners.length];
      return sum + Math.hypot(q.x - p.x, q.y - p.y);
    }, 0);
    ctx.save();
    const alpha = Math.min(1, visible * 1.4);
    this.trace(ctx, hull, true);
    ctx.globalAlpha = alpha * 0.26;
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.setLineDash([length * visible, length]);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(2, 3.2 * corners[0].scale);
    ctx.stroke();
    ctx.restore();
  }

  private drawTrails(ctx: CanvasRenderingContext2D, actors: readonly Actor[], time: number): void {
    const samples = 12;
    ctx.save();
    for (const { element, motion } of actors) {
      if (!isPlayerElement(element)) continue;
      const places = Array.from({ length: samples + 1 }, (_, i) => {
        const past = motion(easeInOutCubic(clamp01(time - TRAIL_MS * (1 - i / samples))));
        return { x: element.position.x + past.x, y: element.position.y + past.y };
      });
      const moved = Math.hypot(places[samples].x - places[0].x, places[samples].y - places[0].y);
      if (moved < 12) continue;
      // One shape that widens towards the player and fades towards its end.
      const seen = places.map((p) => this.camera.project(p.x, p.y));
      const width = (element.radius ?? PLAYER_RADIUS) * 0.62;
      const sides = seen.map((p, i) => {
        const from = seen[Math.max(0, i - 1)];
        const to = seen[Math.min(samples, i + 1)];
        const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
        const half = (width * p.scale * i) / samples / length;
        return { x: -(to.y - from.y) * half, y: (to.x - from.x) * half };
      });
      const glow = ctx.createLinearGradient(seen[0].x, seen[0].y, seen[samples].x, seen[samples].y);
      const trail = this.printed ? '0,0,0' : '255,228,92';
      glow.addColorStop(0, `rgba(${trail},0)`);
      glow.addColorStop(1, `rgba(${trail},${Math.min(1, moved / 50) * (this.printed ? 0.3 : 0.6)})`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      seen.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x + sides[i].x, p.y + sides[i].y)));
      for (let i = samples; i > 0; i -= 1) ctx.lineTo(seen[i].x - sides[i].x, seen[i].y - sides[i].y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- players and things ----------------------------------------------------

  private seesVision(player: PlayerElement): boolean {
    const { orientation } = this.show;
    return orientation?.enabled === true && orientation.showVision === true && player.showVision !== false;
  }

  private drawVision(ctx: CanvasRenderingContext2D, player: PlayerElement, at: Position, facing: number, colors: TeamColors, alpha: number): void {
    const reach = (player.radius ?? PLAYER_RADIUS) * VISION_REACH;
    const points = [at];
    for (let i = 0; i <= 12; i += 1) {
      const angle = ((facing - 90 - 30 + i * 5) * Math.PI) / 180;
      points.push({ x: at.x + Math.cos(angle) * reach, y: at.y + Math.sin(angle) * reach });
    }
    ctx.save();
    this.trace(ctx, points, true);
    ctx.globalAlpha = alpha * 0.3;
    ctx.fillStyle = colors.fill;
    ctx.fill();
    ctx.globalAlpha = alpha * 0.8;
    ctx.strokeStyle = this.printed ? '#000000' : colors.fill;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  /** Smallest size of a text on the screen; a file has its own. */
  private leastText(onScreen: number): number {
    return this.filed ? Math.min(this.width, this.height) * FILE_TEXT : onScreen;
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, player: PlayerElement, at: ScreenPoint, facing: number, colors: TeamColors, alpha: number): void {
    const { squash, tilt, look } = this.camera;
    const radius = this.playerRadius(player, at.scale);
    const thickness = radius * 0.62 * Math.sin(tilt);
    const { orientation } = this.show;
    // From straight above a player looks as on the board.
    const flat = tilt === 0;
    const mono = this.show.mono ? monoLook(player) : null;
    const outline = flat ? flatOutline(player.shape, facing, look) : bodyOutline(player.shape, facing, look);
    const body = (lift: number, grow = 0) => {
      const r = radius + grow;
      ctx.beginPath();
      if (!outline) ctx.ellipse(at.x, at.y - lift, r, r * squash, 0, 0, Math.PI * 2);
      else {
        outline.forEach(([right, away], i) => {
          const x = at.x + right * r;
          const y = at.y - lift - away * r * squash;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
      }
    };

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineJoin = 'round';
    // Seen from straight above a body casts no shadow: a round one stuck out of a triangle.
    ctx.fillStyle = this.printed || flat ? 'transparent' : 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(at.x + radius * 0.2, at.y + radius * 0.2, radius * 1.04, radius * squash * (outline ? 0.92 : 1.02), 0, 0, Math.PI * 2);
    ctx.fill();
    if (flat && !this.printed && !mono) {
      body(-radius * 0.13);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fill();
    }
    if (mono?.keeper) {
      body(0, radius * (KEEPER_RING.grow - 1));
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = MONO_INK;
      ctx.lineWidth = (radius * KEEPER_RING.width) / PLAYER_RADIUS;
      ctx.stroke();
    }

    const side = shade(mono ? mono.fill : colors.fill, mono?.fill === '#ffffff' ? -0.2 : -0.42);
    if (orientation?.enabled && orientation.showArms) {
      const angle = ((facing - 90) * Math.PI) / 180;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const place = (x: number, y: number, lift: number): [number, number] => {
        const seen = look(x * cos - y * sin, x * sin + y * cos);
        return [at.x + seen.right, at.y - seen.away * squash - lift];
      };
      const arms = ([-1, 1] as const).map((s) => armShape(radius, s, player.shape));
      for (const [lift, fill, stroke] of [[thickness * 0.2, side, side], [thickness * 0.75, colors.fill, shade(colors.fill, -0.55)]] as const) {
        for (const { outline: arm, hand } of arms) {
          ctx.beginPath();
          for (let i = 0; i < arm.length; i += 2) {
            const [x, y] = place(arm[i], arm[i + 1], lift);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.strokeStyle = stroke;
          ctx.lineWidth = Math.max(1, radius * 0.09);
          ctx.stroke();
          ctx.fill();
          if (fill === side) continue;
          const [x, y] = place(hand.x, hand.y, lift);
          ctx.beginPath();
          ctx.ellipse(x, y, radius * 0.2, radius * 0.2 * ((1 + squash) / 2), 0, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.stroke();
          ctx.fill();
        }
      }
    }

    ctx.fillStyle = side;
    const layers = Math.max(1, Math.ceil(thickness / 1.5));
    for (let i = 0; i < layers; i += 1) {
      body((thickness * i) / layers);
      ctx.fill();
    }
    body(thickness);
    if (mono) {
      drawMonoBody(ctx, () => body(thickness), mono, radius, at.x, at.y - thickness);
    } else {
      let fill: string | CanvasGradient = colors.fill;
      if (flat) {
        const unit = radius / PLAYER_RADIUS;
        fill = ctx.createLinearGradient(at.x - 10 * unit, at.y - 18 * unit, at.x + 10 * unit, at.y + 18 * unit);
        fill.addColorStop(0, mixColor(colors.fill, 255, 0.18));
        fill.addColorStop(0.5, colors.fill);
        fill.addColorStop(1, mixColor(colors.fill, 0, 0.12));
      }
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = this.printed ? '#000000' : flat ? '#ffffff' : 'rgba(255,255,255,0.6)';
      ctx.lineWidth = Math.max(1, radius * (flat ? 0.1 : 0.07));
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (player.number != null) {
      let size = ((player.fontSize ?? 14) / (player.radius ?? PLAYER_RADIUS)) * radius * 1.53;
      // A file is read small, but the number stays on its piece.
      if (this.filed) size = Math.max(size, Math.min(radius * 1.7, Math.min(this.width, this.height) * FILE_NUMBER));
      ctx.font = `700 ${size}px ${BOARD_FONT_STACK}`;
      if (mono?.stripes) {
        const unit = radius / PLAYER_RADIUS;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(at.x - (NUMBER_PLATE.width / 2) * unit, at.y - thickness - (NUMBER_PLATE.height / 2) * unit, NUMBER_PLATE.width * unit, NUMBER_PLATE.height * unit);
      }
      ctx.fillStyle = mono?.number ?? colors.text;
      ctx.fillText(String(player.number), at.x, at.y - thickness + size * 0.05);
    }
    ctx.restore();
  }

  // ---- names -----------------------------------------------------------------

  private playerRadius(player: PlayerElement, scale: number): number {
    // Never smaller than readable on a phone.
    return Math.max((player.radius ?? PLAYER_RADIUS) * PLAYER_SIZE * scale, 8);
  }

  /** The box of a standing player on the screen, around the middle of their body. */
  private playerBox(player: PlayerElement, at: ScreenPoint): { x: number; y: number; rx: number; ry: number } {
    const radius = this.playerRadius(player, at.scale);
    const thickness = radius * 0.62 * Math.sin(this.camera.tilt);
    return { x: at.x, y: at.y - thickness / 2, rx: radius, ry: radius * this.camera.squash + thickness / 2 };
  }

  private nameSize(ctx: CanvasRenderingContext2D, player: PlayerElement, scale: number): { font: number; width: number; height: number } {
    const least = this.filed ? Math.min(this.width, this.height) * FILE_NAME : 11;
    const font = Math.max(least, this.playerRadius(player, scale) * 0.8);
    ctx.font = `600 ${font}px ${BOARD_FONT_STACK}`;
    return { font, width: ctx.measureText(player.label ?? '').width + font * 1.3, height: font * 1.55 };
  }

  private nameSides(ctx: CanvasRenderingContext2D, step: number, flat: boolean): Map<string, LabelSide> {
    const key = `${step}${flat ? ' flat' : ''}`;
    let found = this.sides.get(key);
    if (found) return found;
    const { width, height } = this;
    const shown = this.camera;
    // With the camera at rest, so the names do not change sides while it tilts in.
    this.camera = createCamera({ frame: this.frame, width, height, tilt: flat ? 0 : this.tilt, turned: this.turned, margin: this.margin });
    const bodies = this.show.steps[step].elements.flatMap((element) => {
      if (isPlayerElement(element)) {
        const at = this.camera.project(element.position.x, element.position.y);
        const label = element.label && element.showLabel === true ? this.nameSize(ctx, element, at.scale) : undefined;
        return [{ id: element.id, ...this.playerBox(element, at), label }];
      }
      if (!isBallElement(element) || element.variant === 'cluster') return [];
      const at = this.camera.project(element.position.x, element.position.y);
      const radius = Math.max((element.radius ?? BALL_RADIUS) * 0.82 * at.scale, 4.5);
      return [{ id: element.id, x: at.x, y: at.y, rx: radius, ry: radius }];
    });
    this.camera = shown;
    found = placeLabels(bodies, 2);
    this.sides.set(key, found);
    return found;
  }

  private drawName(
    ctx: CanvasRenderingContext2D,
    player: PlayerElement,
    at: ScreenPoint,
    colors: TeamColors,
    alpha: number,
    { index, progress }: Moment,
    flat: boolean,
  ): void {
    const now = this.nameSides(ctx, index, flat).get(player.id);
    const then = index + 1 < this.show.steps.length ? this.nameSides(ctx, index + 1, flat).get(player.id) : undefined;
    const side = now ?? then ?? 'below';
    const size = this.nameSize(ctx, player, at.scale);
    const body = this.playerBox(player, at);
    const from = labelOffset(side, body, size, size.font * 0.3);
    const to = labelOffset(then ?? side, body, size, size.font * 0.3);
    // It slides from its side in one step to its side in the next one.
    const x = Math.max(2, Math.min(this.width - size.width - 2, body.x + from.x + (to.x - from.x) * progress - size.width / 2));
    const y = body.y + from.y + (to.y - from.y) * progress - size.height / 2;
    const stripe = size.font * 0.36;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.roundRect(x, y, size.width, size.height, size.font * 0.3);
    const { printed } = this;
    ctx.fillStyle = printed ? '#ffffff' : 'rgba(11,20,37,0.92)';
    ctx.fill();
    if (printed) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.clip();
    ctx.fillStyle = colors.fill;
    ctx.fillRect(x, y, stripe, size.height);
    ctx.fillStyle = printed ? '#000000' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(player.label!, x + (size.width + stripe) / 2, y + size.height / 2 + size.font * 0.05);
    ctx.restore();
  }

  /** Long passes fly, short ones roll. */
  private ballLift({ pass }: Actor, progress: number): number {
    if (!pass || pass.length < 170) return 0;
    return Math.sin(Math.PI * pass.flight(progress)) * Math.min(85, pass.length * 0.17);
  }

  private drawBall(ctx: CanvasRenderingContext2D, ball: BallElement, place: Position, lift: number, alpha: number, spin: BallSpin | null): void {
    const ground = this.camera.project(place.x, place.y);
    const air = this.camera.project(place.x, place.y, lift);
    const radius = Math.max((ball.radius ?? BALL_RADIUS) * 0.82 * ground.scale * (1 + lift / 260), 4.5);
    const y = air.y - radius * 0.55 * Math.sin(this.camera.tilt);
    ctx.save();
    ctx.globalAlpha = this.printed ? 0 : alpha * (0.42 - Math.min(0.2, lift / 400));
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(ground.x + radius * 0.2, ground.y + radius * 0.15, radius, radius * this.camera.squash, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    const size = ball.radius ?? BALL_RADIUS;
    drawBall(ctx, air.x, y, radius, {
      fill: ball.color ?? '#ffffff',
      ink: ball.strokeColor ?? '#1a1a1a',
      rim: ball.strokeColor ?? '#1a1a1a',
      rimWidth: Math.max(1, (ballRimWidth(ball) * radius) / size),
      spin,
    });
    ctx.restore();
  }

  /** The way the ball rolls, as the camera sees it. */
  private ballRoll(ball: BallElement, next: BoardElement[] | null, place: Position): BallSpin | null {
    const arrival = next?.find((e) => e.id === ball.id);
    const spin = arrival && isBallElement(arrival) ? ballSpin(ball.position, arrival.position, place) : null;
    if (!spin) return null;
    const seen = this.camera.look(spin.x, spin.y);
    return { x: seen.right, y: -seen.away, turn: spin.turn };
  }

  /** A text that pops up when its step begins, with a pointer to its player. */
  private drawBubble(ctx: CanvasRenderingContext2D, bubble: TextElement, at: ScreenPoint, moment: Moment, actors: readonly Actor[]): void {
    const { index, progress, time, emphasis, nextEmphasis } = moment;
    const { steps } = this.show;
    const has = (step: number) => !!steps[step]?.elements.some((e) => e.id === bubble.id);
    const visible = has(index) && has(index + 1) && time > 0 ? 1 : has(index) ? emphasis : nextEmphasis;
    const sprite = this.assets.sprite(bubble);
    if (!sprite || visible <= 0.01) return;
    const scale = Math.max(at.scale, this.leastText(MIN_BUBBLE_TEXT) / boardFontSize(bubble.fontSize));
    const look = textLook(bubble, { print: isLightPitch(this.show.pitchSettings.primaryColor), style: this.captionStyle });
    const anchor = actors.find(({ element }) => element.id === bubble.anchorId);
    const pop = visible < 1 ? 0.7 + 0.3 * visible + 0.16 * Math.sin(Math.PI * visible) : 1;
    const width = sprite.width * scale;
    const height = sprite.height * scale;
    // Bigger letters must not push the bubble off the picture.
    const inside = (value: number, size: number, room: number) => Math.max(6, Math.min(room - size - 6, value));
    const box = {
      x: inside(at.x + sprite.x * scale, width, this.width),
      y: inside(at.y + sprite.y * scale, height, this.height),
      width,
      height,
    };
    ctx.save();
    ctx.globalAlpha = Math.min(1, visible * 1.5);
    if (anchor && isPlayerElement(anchor.element) && bubble.bubble) {
      const moved = anchor.motion(progress);
      const { position, radius } = anchor.element;
      const foot = this.camera.project(position.x + moved.x, position.y + moved.y);
      const size = Math.max((radius ?? PLAYER_RADIUS) * PLAYER_SIZE * foot.scale, 8);
      const head = { x: foot.x, y: foot.y - size * 0.62 * Math.sin(this.camera.tilt) };
      if (bubble.bubble === 'detail') {
        ctx.beginPath();
        ctx.ellipse(foot.x, foot.y, size * 1.5, size * 1.5 * this.camera.squash, 0, 0, Math.PI * 2);
        ctx.strokeStyle = look.pointer;
        ctx.lineWidth = Math.max(2, size * 0.16);
        ctx.stroke();
      }
      const pointer = bubblePointer(bubble.bubble, box, head, size * (bubble.bubble === 'detail' ? 1.55 : 1.2), scale);
      if (pointer) drawPointer(ctx, pointer, look, scale);
    }
    ctx.translate(box.x + width / 2, box.y + height / 2);
    ctx.scale(pop, pop);
    ctx.drawImage(sprite.image, -width / 2, -height / 2, width, height);
    ctx.restore();
  }

  private drawSprite(ctx: CanvasRenderingContext2D, element: BoardElement, look: BoardElement, place: Position, alpha: number, flat: boolean): void {
    if (isEquipmentElement(look) && !flat) {
      const color = colorOnPitch(look.color, this.show.pitchSettings.primaryColor);
      drawEquipment(ctx, this.camera, { ...look, color }, place, alpha);
      return;
    }
    const sprite = this.assets.sprite(element);
    if (!sprite) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (isTextElement(look) && isTextElement(element)) {
      const grown = look.fontSize / element.fontSize;
      // Its middle, wherever the camera stands, so a turned board does not move it aside.
      const at = this.camera.project(place.x + (sprite.x + sprite.width / 2) * grown, place.y + (sprite.y + sprite.height / 2) * grown);
      // Text stays readable at the far end, too.
      const scale = Math.max(at.scale * grown, this.leastText(11) / boardFontSize(element.fontSize));
      ctx.translate(at.x, at.y);
      // It stands upright and faces the viewer.
      ctx.scale(scale, scale);
      if (!flat) {
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowOffsetY = 1.6 * scale * this.ratio;
        ctx.shadowBlur = 2.4 * scale * this.ratio;
      }
      ctx.drawImage(sprite.image, -sprite.width / 2, -sprite.height / 2, sprite.width, sprite.height);
    } else {
      const at = this.camera.project(place.x, place.y);
      let { scale } = at;
      ctx.translate(at.x, at.y);
      if (isEquipmentElement(look) && isEquipmentElement(element)) {
        scale *= look.scale / (element.scale || 1);
        ctx.rotate(((look.rotation - (this.camera.turned ? 90 : 0)) * Math.PI) / 180);
      }
      ctx.scale(scale, scale);
      ctx.drawImage(sprite.image, sprite.x, sprite.y, sprite.width, sprite.height);
    }
    ctx.restore();
  }

  // ---- titles -----------------------------------------------------------------

  private drawTitles(ctx: CanvasRenderingContext2D, { index, emphasis, nextEmphasis }: Moment, band?: CaptionBand): void {
    const { steps } = this.show;
    const title = steps[index]?.title;
    const next = steps[index + 1]?.title;
    const own = steps[index]?.titleLook;
    // The same words in two phases stay on the screen.
    if (title && title === next) this.drawTitle(ctx, title, index === 0 ? Math.max(emphasis, nextEmphasis) : 1, band, own);
    else {
      if (title) this.drawTitle(ctx, title, emphasis, band, own);
      if (next) this.drawTitle(ctx, next, nextEmphasis, band, steps[index + 1]?.titleLook);
    }
  }

  private drawTitle(ctx: CanvasRenderingContext2D, title: string, visible: number, band?: CaptionBand, own?: CaptionLookOverride): void {
    if (visible <= 0) return;
    const { width, height } = this;
    const chosen = this.captionStyle?.align;
    const colors = coachColors(this.captionStyle, own);
    const wide = this.isWide();
    const align = band?.align ?? chosen ?? 'center';
    // Beside each other on a wide screen: a plate in the middle must end before the mark.
    const beside = wide && align === 'center' && this.show.mark && !this.markCrowds();
    const room = band?.maxWidth ?? (wide && !(this.show.mark && this.markCrowds())
      ? Math.min(width * 0.56, beside ? width - 2 * (markWidth(ctx, markSize(width, height)) + markSize(width, height) * 1.6) : width)
      : width - 32);
    const { printed } = this;
    const words = title.toLocaleUpperCase();
    const short = Math.min(width, height);
    ctx.save();
    let size = band ? Math.min(Math.max(this.captionSize(), short * FILE_CAPTION), short * 0.06) : this.captionSize();
    size *= Math.min(colors.factor, MAX_TITLE_FACTOR);
    ctx.font = `400 ${size}px ${CAPTION_FONT_STACK}`;
    // One line: letters and plate get smaller together.
    const around = printed ? 0 : PLATE.pad * 2 + PLATE.bar + PLATE.slant;
    size *= Math.min(1, room / (ctx.measureText(words).width + around * size));
    ctx.font = `400 ${size}px ${CAPTION_FONT_STACK}`;
    const text = ctx.measureText(words).width;
    const plate = text + around * size;
    ctx.globalAlpha = Math.min(1, visible);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const mark = markSize(width, height);
    const x = band?.x ?? (align === 'left' ? mark * 1.2 : align === 'right' ? width - mark * 1.2 : width / 2);
    const left = align === 'left' ? x : align === 'right' ? x - plate : x - plate / 2;
    const y = (band?.y ?? height - this.captionLift() - size * 0.36) + (1 - visible) * size * 0.3;
    if (!printed) {
      const top = y - (size * PLATE.height) / 2;
      const bottom = top + size * PLATE.height;
      const slant = size * PLATE.slant;
      const slab = (from: number, to: number, color: string) => {
        ctx.beginPath();
        ctx.moveTo(from + slant, top);
        ctx.lineTo(to + slant, top);
        ctx.lineTo(to, bottom);
        ctx.lineTo(from, bottom);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      };
      slab(left, left + plate - slant, colors.plate);
      if (colors.mark) slab(left, left + size * PLATE.bar, colors.mark);
      if (colors.markLine) slab(left + size * PLATE.bar, left + size * (PLATE.bar + 0.06), colors.markLine);
    }
    ctx.fillStyle = printed ? '#000000' : colors.ink;
    ctx.fillText(words, left + (printed ? 0 : size * (PLATE.bar + PLATE.pad + PLATE.slant / 2)), y + size * 0.04);
    ctx.restore();
  }
}
