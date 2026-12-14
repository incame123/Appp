import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import {
  BOOSTERS,
  BUBBLE_SKINS,
  CANNON_SKINS,
  THEME_LIST,
} from '../game/catalog';
import {
  BoosterType,
  BubbleSkinId,
  CannonSkinId,
  PlayerProgress,
  ThemeId,
} from '../game/types';
import {
  BoosterIcon,
  BubblePreviewSvg,
  CannonPreviewSvg,
  CoinIcon,
} from './GameIcons';

interface ShopScreenProps {
  progress: PlayerProgress;
  onBuyOrEquipBubble: (id: BubbleSkinId, price: number) => void;
  onBuyOrEquipCannon: (id: CannonSkinId, price: number) => void;
  onBuyOrEquipTheme: (id: ThemeId, price: number) => void;
  onBuyBooster: (type: BoosterType, price: number) => void;
  onBack: () => void;
}

type ShopTab = 'bubbles' | 'cannons' | 'themes' | 'boosters';

export function ShopScreen({
  progress,
  onBuyOrEquipBubble,
  onBuyOrEquipCannon,
  onBuyOrEquipTheme,
  onBuyBooster,
  onBack,
}: ShopScreenProps) {
  const [tab, setTab] = useState<ShopTab>('bubbles');

  const tabs: Array<{ id: ShopTab; label: string }> = [
    { id: 'bubbles', label: 'Bubbles' },
    { id: 'cannons', label: 'Cannons' },
    { id: 'themes', label: 'Themes' },
    { id: 'boosters', label: 'Boosters' },
  ];

  return (
    <div
      className="flex flex-col w-full h-full px-4 pt-3 pb-4"
      data-testid="shop-screen"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Home"
          className="game-btn-secondary flex items-center justify-center w-11 h-11 rounded-2xl text-white cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h1 className="font-display text-2xl font-bold tracking-wide text-white hud-text-stroke">
          SHOP
        </h1>

        <div className="flex items-center gap-1.5 h-10 px-3 rounded-2xl bg-[#0D1A47]/90 border border-amber-400/35">
          <CoinIcon className="w-5 h-5" />
          <span
            className="font-display text-sm font-bold text-amber-200 tabular-nums"
            data-testid="shop-coins"
          >
            {progress.coins.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl game-panel-inner mb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-9 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-sky-500 text-white shadow-[0_2px_0_#0369a1]'
                : 'text-sky-200/80 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Collectible Tile Grid */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-2">
        {tab === 'bubbles' && (
          <div className="grid grid-cols-2 gap-3">
            {BUBBLE_SKINS.map((skin) => {
              const owned = progress.ownedBubbleSkins.includes(skin.id);
              const equipped = progress.equippedBubbleSkin === skin.id;
              const canAfford = progress.coins >= skin.price;

              return (
                <div
                  key={skin.id}
                  className={`game-panel rounded-3xl p-3.5 flex flex-col items-center text-center ${
                    equipped ? 'ring-2 ring-cyan-300' : ''
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 py-2">
                    <BubblePreviewSvg color="red" skin={skin.id} size={34} />
                    <BubblePreviewSvg color="blue" skin={skin.id} size={38} />
                    <BubblePreviewSvg color="yellow" skin={skin.id} size={34} />
                  </div>
                  <h2 className="font-display text-base font-bold text-white mt-1">
                    {skin.name}
                  </h2>
                  <p className="text-[11px] text-sky-200/75 mt-0.5 mb-3 leading-snug">
                    {skin.description}
                  </p>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipBubble(skin.id, skin.price)}
                    className={`w-full h-10 rounded-xl font-display text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      equipped
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                        : owned
                          ? 'game-btn-primary text-white'
                          : 'game-btn-gold text-[#2B1600]'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Equipped</span>
                      </>
                    ) : owned ? (
                      <span>Equip</span>
                    ) : (
                      <>
                        <CoinIcon className="w-4 h-4" />
                        <span className="tabular-nums">{skin.price}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'cannons' && (
          <div className="grid grid-cols-2 gap-3">
            {CANNON_SKINS.map((skin) => {
              const owned = progress.ownedCannonSkins.includes(skin.id);
              const equipped = progress.equippedCannonSkin === skin.id;
              const canAfford = progress.coins >= skin.price;

              return (
                <div
                  key={skin.id}
                  className={`game-panel rounded-3xl p-3.5 flex flex-col items-center text-center ${
                    equipped ? 'ring-2 ring-cyan-300' : ''
                  }`}
                >
                  <div className="py-1">
                    <CannonPreviewSvg skinId={skin.id} size={58} />
                  </div>
                  <h2 className="font-display text-base font-bold text-white mt-1">
                    {skin.name}
                  </h2>
                  <p className="text-[11px] text-sky-200/75 mt-0.5 mb-3 leading-snug">
                    {skin.description}
                  </p>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipCannon(skin.id, skin.price)}
                    className={`w-full h-10 rounded-xl font-display text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      equipped
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                        : owned
                          ? 'game-btn-primary text-white'
                          : 'game-btn-gold text-[#2B1600]'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Equipped</span>
                      </>
                    ) : owned ? (
                      <span>Equip</span>
                    ) : (
                      <>
                        <CoinIcon className="w-4 h-4" />
                        <span className="tabular-nums">{skin.price}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'themes' && (
          <div className="grid grid-cols-2 gap-3">
            {THEME_LIST.map((theme) => {
              const owned = progress.ownedThemes.includes(theme.id);
              const equipped = progress.equippedTheme === theme.id;
              const canAfford = progress.coins >= theme.price;

              return (
                <div
                  key={theme.id}
                  className={`game-panel rounded-3xl p-3.5 flex flex-col items-center text-center ${
                    equipped ? 'ring-2 ring-cyan-300' : ''
                  }`}
                >
                  <div
                    className="w-full h-14 rounded-2xl mb-2 border border-white/15 shadow-inner"
                    style={{
                      background: `linear-gradient(180deg, ${theme.bgTop}, ${theme.bgMid}, ${theme.bgBottom})`,
                    }}
                  />
                  <h2 className="font-display text-base font-bold text-white">
                    {theme.name}
                  </h2>
                  <p className="text-[11px] text-sky-200/75 mt-0.5 mb-3 leading-snug">
                    {theme.description}
                  </p>
                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipTheme(theme.id, theme.price)}
                    className={`w-full h-10 rounded-xl font-display text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      equipped
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                        : owned
                          ? 'game-btn-primary text-white'
                          : 'game-btn-gold text-[#2B1600]'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Active</span>
                      </>
                    ) : owned ? (
                      <span>Use Theme</span>
                    ) : (
                      <>
                        <CoinIcon className="w-4 h-4" />
                        <span className="tabular-nums">{theme.price}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'boosters' && (
          <div className="grid grid-cols-2 gap-3">
            {(Object.keys(BOOSTERS) as BoosterType[]).map((type) => {
              const b = BOOSTERS[type];
              const qty = progress.boosters[type] ?? 0;
              const canAfford = progress.coins >= b.price;

              return (
                <div
                  key={type}
                  className="game-panel rounded-3xl p-3.5 flex flex-col items-center text-center"
                >
                  <div className="relative flex items-center justify-center w-14 h-14 rounded-2xl game-panel-inner mb-2">
                    <BoosterIcon type={type} className="w-9 h-9" />
                    <span className="absolute -top-1.5 -right-1.5 min-w-6 h-6 px-1.5 rounded-full bg-sky-500 text-white font-display text-xs font-bold flex items-center justify-center tabular-nums shadow">
                      {qty}
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold text-white">
                    {b.name}
                  </h2>
                  <p className="text-[11px] text-sky-200/75 mt-0.5 mb-3 leading-snug">
                    {b.description}
                  </p>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyBooster(type, b.price)}
                    className="game-btn-gold w-full h-10 rounded-xl font-display text-sm font-bold text-[#2B1600] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <span>Buy +1 ·</span>
                    <CoinIcon className="w-4 h-4" />
                    <span className="tabular-nums">{b.price}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
