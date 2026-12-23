/** Everything that can be put on the pitch. What is drawn by hand opens Focus with the tool ready. */

import { ARROW_ITEMS, EQUIPMENT_ITEMS, PLAYER_ITEMS, ToolGlyph, ZONE_ITEMS, useTranslation } from '@tmc/ui';
import type { ReactNode } from 'react';
import { useBoardStore } from '../../store';
import { useUIStore, type ActiveTool } from '../../store/useUIStore';
import { WorkIcon } from './icons';

const ZONE_TOOLS = { rect: 'zone', ellipse: 'zone-ellipse', polygon: 'zone-polygon' } as const;

function Tile({ label, shortcut, onClick, children, testId }: {
  label: string; shortcut?: string; onClick: () => void; children: ReactNode; testId: string;
}) {
  return (
    <button type="button" className="work-tile" data-testid={testId} title={shortcut ? `${label} (${shortcut})` : label} onClick={onClick}>
      <span className="flex h-8 items-center justify-center">{children}</span>
      {label}
    </button>
  );
}

export function AddPanel() {
  const { t } = useTranslation();
  const teams = useBoardStore((s) => s.document.teamSettings);
  const board = useBoardStore.getState();
  const draw = (tool: ActiveTool) => useUIStore.getState().setActiveTool(tool);

  return (
    <div className="grid gap-5 p-4">
      <section data-tour="players-menu">
        <h3 className="work-heading">{t('topbar.players')}</h3>
        <div className="work-tiles is-teams">
          {PLAYER_ITEMS.map(({ team, labelKey, shortcut }) => (
            <Tile key={team} testId={`add-player-${team}`} label={teams?.[team]?.name || t(labelKey)} shortcut={shortcut}
              onClick={() => board.addPlayerAtCursor(team)}><ToolGlyph tool={{ player: team }} /></Tile>
          ))}
        </div>
      </section>
      <section data-tour="arrows-menu">
        <h3 className="work-heading">{t('workbench.draw')}</h3>
        <p className="mb-2 text-xs text-muted">{t('workbench.drawHint')}</p>
        <div className="work-tiles">
          {ARROW_ITEMS.map(({ type, shortcut }) => (
            <Tile key={type} testId={`draw-arrow-${type}`} label={t(`contextMenu.arrow.${type}`)} shortcut={shortcut}
              onClick={() => draw(`arrow-${type}` as ActiveTool)}><ToolGlyph tool={{ arrow: type }} /></Tile>
          ))}
          <Tile testId="draw-pen" label={t('workbench.pen')} shortcut="Shift+D" onClick={() => draw('drawing')}><WorkIcon name="pen" /></Tile>
          <Tile testId="draw-marker" label={t('workbench.marker')} onClick={() => draw('highlighter')}><WorkIcon name="marker" /></Tile>
          {ZONE_ITEMS.map(({ shape, shortcut }) => (
            <Tile key={shape} testId={`draw-zone-${shape}`} label={t(`workbench.zones.${shape}`)} shortcut={shortcut}
              onClick={() => draw(ZONE_TOOLS[shape as keyof typeof ZONE_TOOLS])}><ToolGlyph tool={{ zone: shape }} /></Tile>
          ))}
        </div>
      </section>
      <section data-tour="equipment-menu">
        <h3 className="work-heading">{t('workbench.ballAndEquipment')}</h3>
        <div className="work-tiles">
          <Tile testId="add-ball" label={t('contextMenu.header.ball')} shortcut="B" onClick={board.addBallAtCursor}><ToolGlyph tool={{ ball: 'single' }} /></Tile>
          <Tile testId="add-balls" label={t('topbar.ballCluster')} onClick={board.addBallGroupAtCursor}><ToolGlyph tool={{ ball: 'cluster' }} /></Tile>
          {EQUIPMENT_ITEMS.map(({ type, variant, labelKey, shortcut }) => (
            <Tile key={type + (variant ?? '')} testId={`add-${type}${variant ? '-' + variant : ''}`} label={t(labelKey)} shortcut={shortcut}
              onClick={() => board.addEquipmentAtCursor(type, variant)}><ToolGlyph tool={{ equipment: type, variant }} /></Tile>
          ))}
          <Tile testId="add-text" label={t('workbench.text')} shortcut="T" onClick={board.addTextAtCursor}><WorkIcon name="text" /></Tile>
        </div>
      </section>
    </div>
  );
}
