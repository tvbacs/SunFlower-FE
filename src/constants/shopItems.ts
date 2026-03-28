export const SHOP_ITEMS_MAP: Record<string, { image: any; type: string; color?: string }> = {
  'frame_fire': {
    image: { uri: 'https://cdn-icons-png.flaticon.com/512/785/785116.png' },
    type: 'avatar_frame',
    color: '#FF5722'
  },
  'frame_ice': {
    image: require('../../assets/banggialanhlung.png'),
    type: 'avatar_frame',
    color: '#00BFFF'
  },
  'frame_gold': {
    image: require('../../assets/vuongmienhoanggia.png'),
    type: 'avatar_frame',
    color: '#FFD700'
  },
  'badge_scholar': {
    image: require('../../assets/hocgiauyenbac.png'),
    type: 'badge'
  },
  'badge_champion': {
    image: require('../../assets/quanquankiluat.png'),
    type: 'badge'
  }
};
