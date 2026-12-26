import React from 'react';

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary';

interface ItemVisualMeta {
  src: string;
  bg: string;
  border: string;
  rarity: ItemRarity;
}

const ITEM_VISUALS: Record<string, ItemVisualMeta> = {
  // Potions & Maps
  hp_potion: { src: './assets/icons/items/potion_hp.png', bg: 'rgba(244, 63, 94, 0.16)', border: '#fb7185', rarity: 'common' },
  potion_elixir: { src: './assets/icons/items/potion_elixir.png', bg: 'rgba(167, 139, 250, 0.22)', border: '#a78bfa', rarity: 'epic' },
  key_dungeon: { src: './assets/icons/items/key_dungeon.png', bg: 'rgba(251, 191, 36, 0.2)', border: '#fbbf24', rarity: 'rare' },
  country_map: { src: './assets/icons/items/scroll_region_map.png', bg: 'rgba(56, 189, 248, 0.18)', border: '#38bdf8', rarity: 'rare' },
  world_map: { src: './assets/icons/items/scroll_world_map.png', bg: 'rgba(251, 191, 36, 0.22)', border: '#fbbf24', rarity: 'legendary' },
  // Equipment
  star_blade: { src: './assets/icons/items/weapon_dagger.png', bg: 'rgba(96, 165, 250, 0.18)', border: '#60a5fa', rarity: 'rare' },
  astral_staff: { src: './assets/icons/items/weapon_staff.png', bg: 'rgba(167, 139, 250, 0.22)', border: '#a78bfa', rarity: 'epic' },
  dragon_lance: { src: './assets/icons/items/weapon_staff.png', bg: 'rgba(251, 191, 36, 0.24)', border: '#f59e0b', rarity: 'legendary' },
  violet_cloak: { src: './assets/icons/items/armor_cloak.png', bg: 'rgba(139, 92, 246, 0.2)', border: '#8b5cf6', rarity: 'rare' },
  mythril_robe: { src: './assets/icons/items/armor_cloak.png', bg: 'rgba(56, 189, 248, 0.22)', border: '#38bdf8', rarity: 'epic' },
  pantheon_relic: { src: './assets/icons/items/acc_emblem.png', bg: 'rgba(251, 191, 36, 0.25)', border: '#fbbf24', rarity: 'legendary' },
  // Ingredients
  flour: { src: './assets/icons/items/mat_flour.png', bg: 'rgba(245, 158, 11, 0.14)', border: '#d97706', rarity: 'common' },
  coffee: { src: './assets/icons/items/mat_coffee_beans.png', bg: 'rgba(180, 83, 9, 0.2)', border: '#b45309', rarity: 'common' },
  berries: { src: './assets/icons/items/mat_apple.png', bg: 'rgba(236, 72, 153, 0.18)', border: '#ec4899', rarity: 'common' },
  milk: { src: './assets/icons/items/mat_milk.png', bg: 'rgba(226, 232, 240, 0.16)', border: '#cbd5e1', rarity: 'common' },
  spices: { src: './assets/icons/items/mat_spice.png', bg: 'rgba(249, 115, 22, 0.2)', border: '#f97316', rarity: 'rare' },
  // Monster Drops
  slime_gel: { src: './assets/icons/items/drop_slime_core.png', bg: 'rgba(52, 211, 153, 0.18)', border: '#34d399', rarity: 'common' },
  shadow_core: { src: './assets/icons/items/drop_shadow_crystal.png', bg: 'rgba(139, 92, 246, 0.22)', border: '#8b5cf6', rarity: 'rare' },
  golem_shard: { src: './assets/icons/items/drop_goblin_badge.png', bg: 'rgba(249, 115, 22, 0.22)', border: '#fb923c', rarity: 'rare' },
  wyvern_scale: { src: './assets/icons/items/drop_dragon_scale.png', bg: 'rgba(56, 189, 248, 0.22)', border: '#38bdf8', rarity: 'epic' },
  astral_feather: { src: './assets/icons/items/drop_dragon_scale.png', bg: 'rgba(244, 63, 94, 0.24)', border: '#fb7185', rarity: 'legendary' },
};

export const ItemIcon: React.FC<{ id: string; size?: number }> = ({ id, size = 28 }) => {
  const meta = ITEM_VISUALS[id] || ITEM_VISUALS.hp_potion;
  const boxSize = Math.max(36, size + 12);
  return (
    <span
      className={`rpg-item-icon rarity-${meta.rarity}`}
      style={{
        width: boxSize,
        height: boxSize,
        background: meta.bg,
        borderColor: meta.border,
      }}
      aria-hidden="true"
    >
      <img
        src={meta.src}
        alt=""
        style={{
          width: '84%',
          height: '84%',
          objectFit: 'contain',
          filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.45))',
        }}
      />
    </span>
  );
};
