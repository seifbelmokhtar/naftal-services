import { Product } from '../types';

export const PRODUCT_IMAGES = {
  naftiliaOil: '/src/assets/images/naftal_naftilia_lubrifiant_1796757935666.jpg',
  naftiliaVps15w40Blue: '/src/assets/images/naftilia_vps_15w40_blue_1798193381222.jpg',
  sirghazGplOil: '/src/assets/images/sirghaz_gpl_oil_1798192832780.jpg',
  naftiliaHotClimateOil: '/src/assets/images/naftilia_hot_climate_oil_1798181349612.jpg',
  naftiliaVp15w40Slate: '/src/assets/images/naftilia_vp_15w40_slate_1798193636069.jpg',
  naftiliaSuper20w50Red: '/src/assets/images/naftilia_super_20w50_red_1798192979833.jpg',
  naftalGearOil: '/src/assets/images/naftal_gear_oil_can_1798180626655.jpg',
  tamiliaOilCan: '/src/assets/images/tamilia_oil_can_1798193381534.jpg',
  cheliaDieselOil: '/src/assets/images/chelia_diesel_oil_1798181349757.jpg',
  cheliaSuperTdCan: '/src/assets/images/chelia_super_td_can_1798193635205.jpg',
  cheliaMonogradeTin: '/src/assets/images/chelia_monograde_tin_1798192709671.jpg',
  cheliaSae10wTin: '/src/assets/images/chelia_sae10w_tin_1798193633619.jpg',
  syntheticAtfOil: '/src/assets/images/synthetic_atf_oil_1798177631135.jpg',
  leichtlauf5w40Purple: '/src/assets/images/leichtlauf_5w40_purple_1798193633783.jpg',
  molygenLimeOil: '/src/assets/images/molygen_lime_oil_1798192709350.jpg',
  superLeichtlauf10w40Blue: '/src/assets/images/super_leichtlauf_10w40_blue_1798193381560.jpg',
  liquiMolyToptecOil: '/src/assets/images/liqui_moly_toptec_oil_1798181226832.jpg',
  toptec4200Teal: '/src/assets/images/toptec_4200_5w30_teal_1798193854327.jpg',
  toptec4210Ice: '/src/assets/images/toptec_4210_0w30_ice_1798192981789.jpg',
  castrolGoldEdgeOil: '/src/assets/images/castrol_gold_edge_oil_1798181101057.jpg',
  edge5w40TdGoldBlack: '/src/assets/images/edge_5w40_td_gold_black_1798193382992.jpg',
  edgeSilver0wOil: '/src/assets/images/edge_silver_0w_oil_1798192708657.jpg',
  edge0w20Ll4TealSilver: '/src/assets/images/edge_0w20_ll4_teal_silver_1798193856244.jpg',
  magnatecGreenOil: '/src/assets/images/magnatec_green_oil_1798181224846.jpg',
  magnatecC3EmeraldSilver: '/src/assets/images/magnatec_c3_emerald_silver_1798193856169.jpg',
  magnatecDieselDpfBlack: '/src/assets/images/magnatec_diesel_dpf_black_1798192981599.jpg',
  atfTransmissionBottle: '/src/assets/images/atf_transmission_bottle_1798180740909.jpg',
  atf1950CobaltBottle: '/src/assets/images/atf_1950_cobalt_bottle_1798193856096.jpg',
  transmaxDexron6Bottle: '/src/assets/images/transmax_dexron6_bottle_1798192980667.jpg',
  atfRed12001400: '/src/assets/images/atf_red_1200_1400_1798192599183.jpg',
  atf1400AmberBottle: '/src/assets/images/atf_1400_amber_bottle_1798193855154.jpg',
  dualClutchDctOil: '/src/assets/images/dual_clutch_dct_oil_1798181226799.jpg',
  transmaxDualChampagne: '/src/assets/images/transmax_dual_champagne_1798193855775.jpg',
  industrialOilGrease: '/src/assets/images/industrial_oil_grease_1798177632028.jpg',
  tiska46BluePail: '/src/assets/images/tiska_46_blue_pail_1798193637016.jpg',
  tiskaHydraulicPail68: '/src/assets/images/tiska_hydraulic_pail_68_1798192711833.jpg',
  tiskaStdAmberDrum: '/src/assets/images/tiska_std_amber_drum_1798193635894.jpg',
  fodda320GearDrum: '/src/assets/images/fodda_320_gear_drum_1798192599260.jpg',
  usedOilDrum: '/src/assets/images/used_oil_drum_1798181099781.jpg',
  lithiumGreaseTub: '/src/assets/images/lithium_grease_tub_1798180741963.jpg',
  tessalaVBottle: '/src/assets/images/tessala_v_bottle_1798193382023.jpg',
  tourismeTire: '/src/assets/images/naftal_continental_pneu_1796757936861.jpg',
  r1416565Cl2Tire: '/src/assets/images/r14_165_65_cl2_tire_1798194374514.jpg',
  r14HTouringTire: '/src/assets/images/r14_h_touring_tire_1798192829677.jpg',
  r1418565HTire: '/src/assets/images/r14_185_65_h_tire_1798195474828.jpg',
  touringR1480Tire: '/src/assets/images/touring_r14_80_tire_1798192598903.jpg',
  r1418580TlTire: '/src/assets/images/r14_185_80_tl_clean_1798195489632.jpg',
  r1417580Tire: '/src/assets/images/r14_175_80_tire_1798193145810.jpg',
  compactR13Tire: '/src/assets/images/compact_r13_tire_1798181224626.jpg',
  r1316565Tire: '/src/assets/images/r13_165_65_tire_1798195474119.jpg',
  r1317570Tire: '/src/assets/images/r13_175_70_tire_1798193143138.jpg',
  economyR13NarrowTire: '/src/assets/images/economy_r13_narrow_tire_1798192598920.jpg',
  r1315570Tire: '/src/assets/images/r13_155_70_tire_1798195474219.jpg',
  r1314580Tire: '/src/assets/images/r13_145_80_tire_1798193144620.jpg',
  sedanR15Tire: '/src/assets/images/sedan_r15_tire_1798181225137.jpg',
  r1521565HTire: '/src/assets/images/r15_215_65_h_tire_1798194375720.jpg',
  wideR15SpeedVTire: '/src/assets/images/wide_r15_speed_v_tire_1798192598229.jpg',
  r1520565VTire: '/src/assets/images/r15_205_65_v_tire_1798194371859.jpg',
  r1519555SportTire: '/src/assets/images/r15_195_55_sport_tire_1798193144954.jpg',
  tourismeXlR15Tire: '/src/assets/images/tourisme_xl_r15_tire_1798181348206.jpg',
  r1518560XlTire: '/src/assets/images/r15_185_60_xl_tire_1798194375575.jpg',
  r15XlHighloadTire: '/src/assets/images/r15_xl_highload_tire_1798192829969.jpg',
  r1518565XlTire: '/src/assets/images/r15_185_65_xl_tire_1798194373731.jpg',
  tourismeSportTire: '/src/assets/images/tourisme_sport_tire_1798181099428.jpg',
  r1620560Sl3Tire: '/src/assets/images/r16_205_60_sl3_tire_1798194371779.jpg',
  r16VUltracontactTire: '/src/assets/images/r16_v_ultracontact_tire_1798192831772.jpg',
  r1619555SportTire: '/src/assets/images/r16_195_55_sport_tire_1798194200232.jpg',
  xlSportR16R17Tire: '/src/assets/images/xl_sport_r16_r17_tire_1798181349297.jpg',
  r1621560XlTire: '/src/assets/images/r16_215_60_xl_tire_1798194202054.jpg',
  sportR17AlloyTire: '/src/assets/images/sport_r17_alloy_tire_1798192711485.jpg',
  r1720545Pc6Tire: '/src/assets/images/r17_205_45_pc6_tire_1798193999516.jpg',
  suvAllTerrainTire: '/src/assets/images/suv_allterrain_tire_1798180859756.jpg',
  suvCclx225570R16: '/src/assets/images/suv_cclx2_255_70_r16_1798194001319.jpg',
  suvOffroad80Tire: '/src/assets/images/suv_offroad_80_tire_1798192832251.jpg',
  suvAtr21580R15: '/src/assets/images/suv_atr_215_80_r15_1798194000262.jpg',
  suvHighwayHtTire: '/src/assets/images/suv_highway_ht_tire_1798181348723.jpg',
  suvHt26570R16: '/src/assets/images/suv_ht_265_70_r16_1798194201114.jpg',
  suvR17R18LuxuryTire: '/src/assets/images/suv_r17_r18_luxury_tire_1798192709961.jpg',
  suvPc523565R17: '/src/assets/images/suv_pc5_235_65_r17_1798193999127.jpg',
  vanCommercialTire: '/src/assets/images/van_commercial_tire_1798180741863.jpg',
  van195R14cTire: '/src/assets/images/van_195_r14c_tire_1798194199716.jpg',
  vanContact100Tire: '/src/assets/images/van_contact_100_tire_1798192832627.jpg',
  van195R15cTire: '/src/assets/images/van_195_r15c_tire_1798194202089.jpg',
  vanR16cHeavyTire: '/src/assets/images/van_r16c_heavy_tire_1798181349998.jpg',
  van18575R16cTire: '/src/assets/images/van_185_75_r16c_tire_1798194201224.jpg',
  van22575R16cHeavy: '/src/assets/images/van_225_75_r16c_heavy_1798192980467.jpg',
  heavyTruckTire: '/src/assets/images/heavy_truck_tire_1798177631756.jpg',
  truck31580SteerTire: '/src/assets/images/truck_315_80_steer_tire_1798193998802.jpg',
  forkliftSolidTire: '/src/assets/images/forklift_solid_tire_1798180739921.jpg',
  forklift6009Tire: '/src/assets/images/forklift_600_9_tire_1798193999640.jpg',
  tireFlapRubber: '/src/assets/images/tire_flap_rubber_1798180623103.jpg',
  butaneCylinder: '/src/assets/images/naftal_butane_b13_1796757936325.jpg',
  gasCylinder6kg: '/src/assets/images/gas_cylinder_6kg_1798180622757.jpg',
  gas6kgWithValve: '/src/assets/images/gas_6kg_with_valve_1798193259862.jpg',
  gplKitValves: '/src/assets/images/gpl_kit_valves_1798177632157.jpg',
  lpgFilterCartridge: '/src/assets/images/lpg_filter_cartridge_1798180861021.jpg',
  lpgSeqInlineFilter: '/src/assets/images/lpg_seq_inline_filter_1798193262731.jpg',
  lpgPolyvanneD315: '/src/assets/images/lpg_polyvanne_d315_1798180862698.jpg',
  lpgOverhaulGasketKit: '/src/assets/images/lpg_overhaul_gasket_kit_1798181099914.jpg',
  butaneRegulatorHome: '/src/assets/images/butane_regulator_home_1798181100638.jpg',
  lpgGasChangeover: '/src/assets/images/lpg_gas_changeover_1798180624906.jpg',
  lpgSafetyRegulatorValve: '/src/assets/images/lpg_safety_regulator_valve_1798193263293.jpg',
  safetyMask066: '/src/assets/images/safety_mask_066_1798180625393.jpg',
  gasStovePop1: '/src/assets/images/gas_stove_pop1_1798177633400.jpg',
  batteryKit: '/src/assets/images/naftal_batterie_kit_1796757936080.jpg',
  batteryDry36ahCompact: '/src/assets/images/battery_dry_36ah_compact_1798192979259.jpg',
  batteryDry75ahKit: '/src/assets/images/battery_dry_75ah_kit_1798193146670.jpg',
  batteryDry110ahKit: '/src/assets/images/battery_dry_110ah_kit_1798193263387.jpg',
  batteryHeavy200ah: '/src/assets/images/battery_heavy_200ah_1798180860518.jpg',
  batteryWet63ah: '/src/assets/images/battery_wet_63ah_1798180861520.jpg',
  coolantGlaceol: '/src/assets/images/naftal_glaceol_liquide_1796757936783.jpg',
  glaceolGreen2lBottle: '/src/assets/images/glaceol_green_2l_bottle_1798193144299.jpg',
  coolantG12G13: '/src/assets/images/glaceol_coolant_5l_1798180624680.jpg',
  glaceolG12Pink2l: '/src/assets/images/glaceol_g12_pink_2l_1798193264011.jpg',
  glaceolG13Violet: '/src/assets/images/glaceol_g13_violet_1798192598653.jpg',
  glaceolG13Violet2l: '/src/assets/images/glaceol_g13_violet_2l_1798193379017.jpg',
  coolant24lDrum: '/src/assets/images/coolant_24l_drum_1798181226275.jpg',
  autoCareLiquids: '/src/assets/images/auto_care_liquids_1798177632069.jpg',
  laveGlace5lBlue: '/src/assets/images/lave_glace_5l_blue_1798193263186.jpg',
  demineralizedWater1l: '/src/assets/images/demineralized_water_1l_1798181098977.jpg',
  carShampooBottle: '/src/assets/images/car_shampoo_bottle_1798180862653.jpg',
  fuelStation: '/src/assets/images/naftal_station_carburant_1796757937045.jpg',
  fuelEssenceNozzle: '/src/assets/images/fuel_essence_nozzle_1798180741054.jpg',
  fuelGasoilNozzle: '/src/assets/images/fuel_gasoil_nozzle_1798180741463.jpg',
} as const;

export const CATEGORY_IMAGES: Record<string, string> = {
  Lubrifiants: PRODUCT_IMAGES.naftiliaOil,
  Pneumatiques: PRODUCT_IMAGES.tourismeTire,
  'GPL & Butane': PRODUCT_IMAGES.butaneCylinder,
  Batteries: PRODUCT_IMAGES.batteryKit,
  Liquides: PRODUCT_IMAGES.coolantGlaceol,
  Carburants: PRODUCT_IMAGES.fuelStation,
};

const BUILT_IN_IMAGE_SET = new Set<string>(Object.values(PRODUCT_IMAGES));

export function getCategoryImage(category: string): string {
  return CATEGORY_IMAGES[category] ?? PRODUCT_IMAGES.naftiliaOil;
}

export function resolveProductImage(
  product: Pick<Product, 'cat'> & Partial<Pick<Product, 'nom' | 'sub' | 'ref'>>
): string {
  const cat = (product.cat || '').trim();
  const text = `${product.nom || ''} ${product.sub || ''} ${product.ref || ''}`.toUpperCase();

  if (cat === 'Lubrifiants') {
    if (/USAGERS|RÉCUP|RECUP/.test(text)) {
      return PRODUCT_IMAGES.usedOilDrum;
    }
    if (/TESSALA\s*V\b/.test(text)) {
      return PRODUCT_IMAGES.tessalaVBottle;
    }
    if (/TESSALA|GRAISSE/.test(text)) {
      return PRODUCT_IMAGES.lithiumGreaseTub;
    }
    if (/FODDA/.test(text)) {
      return PRODUCT_IMAGES.fodda320GearDrum;
    }
    if (/TISKA|INDUSTRIEL/.test(text)) {
      if (/TISKA-STD/.test(text)) {
        return PRODUCT_IMAGES.tiskaStdAmberDrum;
      }
      if (/\b68\b/.test(text)) {
        return PRODUCT_IMAGES.tiskaHydraulicPail68;
      }
      if (/\b46\b/.test(text)) {
        return PRODUCT_IMAGES.tiska46BluePail;
      }
      return PRODUCT_IMAGES.industrialOilGrease;
    }
    if (/TRANSMAX\s*DUAL/.test(text)) {
      return PRODUCT_IMAGES.transmaxDualChampagne;
    }
    if (/DUAL CLUTCH|\bDCT\b/.test(text)) {
      return PRODUCT_IMAGES.dualClutchDctOil;
    }
    if (/ATF\s*1400/.test(text)) {
      return PRODUCT_IMAGES.atf1400AmberBottle;
    }
    if (/ATF\s*1200/.test(text)) {
      return PRODUCT_IMAGES.atfRed12001400;
    }
    if (/TRANSMAX\s*DEXRON|DEXRON\s*VI/.test(text)) {
      return PRODUCT_IMAGES.transmaxDexron6Bottle;
    }
    if (/ATF\s*1950/.test(text)) {
      return PRODUCT_IMAGES.atf1950CobaltBottle;
    }
    if (/ATF|TRANSMAX|BOÎTE|BOITE/.test(text)) {
      return PRODUCT_IMAGES.atfTransmissionBottle;
    }
    if (/MAGNATEC/.test(text)) {
      if (/DPF|DIESEL/.test(text)) {
        return PRODUCT_IMAGES.magnatecDieselDpfBlack;
      }
      if (/\bC3\b/.test(text)) {
        return PRODUCT_IMAGES.magnatecC3EmeraldSilver;
      }
      return PRODUCT_IMAGES.magnatecGreenOil;
    }
    if (/EDGE /.test(text)) {
      if (/0W-20/.test(text)) {
        return PRODUCT_IMAGES.edge0w20Ll4TealSilver;
      }
      if (/0W-/.test(text)) {
        return PRODUCT_IMAGES.edgeSilver0wOil;
      }
      if (/TURBO\s*DIESEL|5W40TD/.test(text)) {
        return PRODUCT_IMAGES.edge5w40TdGoldBlack;
      }
      return PRODUCT_IMAGES.castrolGoldEdgeOil;
    }
    if (/TOP TEC/.test(text)) {
      if (/4210|0W-30/.test(text)) {
        return PRODUCT_IMAGES.toptec4210Ice;
      }
      if (/4200|5W-30/.test(text)) {
        return PRODUCT_IMAGES.toptec4200Teal;
      }
      return PRODUCT_IMAGES.liquiMolyToptecOil;
    }
    if (/SUPER LEICHTLAUF/.test(text)) {
      return PRODUCT_IMAGES.superLeichtlauf10w40Blue;
    }
    if (/LEICHTLAUF/.test(text)) {
      return PRODUCT_IMAGES.leichtlauf5w40Purple;
    }
    if (/MOLYGEN/.test(text)) {
      return PRODUCT_IMAGES.molygenLimeOil;
    }
    if (/SYNTHOIL|SYNTHÈSE|SYNTHESE/.test(text)) {
      return PRODUCT_IMAGES.syntheticAtfOil;
    }
    if (/CHELIA|CHIFFA/.test(text)) {
      if (/SAE 10 W/.test(text)) {
        return PRODUCT_IMAGES.cheliaSae10wTin;
      }
      if (/CHIFFA/.test(text)) {
        return PRODUCT_IMAGES.cheliaMonogradeTin;
      }
      if (/SUPER\s*TD/.test(text)) {
        return PRODUCT_IMAGES.cheliaSuperTdCan;
      }
      return PRODUCT_IMAGES.cheliaDieselOil;
    }
    if (/TAMILIA/.test(text)) {
      return PRODUCT_IMAGES.tamiliaOilCan;
    }
    if (/TASSILIA|SAE 90/.test(text)) {
      return PRODUCT_IMAGES.naftalGearOil;
    }
    if (/SUPER 20W50/.test(text)) {
      return PRODUCT_IMAGES.naftiliaSuper20w50Red;
    }
    if (/VP\s*SUPER\s*15W40/.test(text)) {
      return PRODUCT_IMAGES.naftiliaVp15w40Slate;
    }
    if (/SAHARI/.test(text)) {
      return PRODUCT_IMAGES.naftiliaHotClimateOil;
    }
    if (/VPS\s*15W40/.test(text)) {
      return PRODUCT_IMAGES.naftiliaVps15w40Blue;
    }
    if (/SIRGHAZ/.test(text)) {
      return PRODUCT_IMAGES.sirghazGplOil;
    }
    return PRODUCT_IMAGES.naftiliaOil;
  }

  if (cat === 'Pneumatiques') {
    if (/FLAP/.test(text)) {
      return PRODUCT_IMAGES.tireFlapRubber;
    }
    if (/MANUTENTION|7\.00-12|6\.00-9|IC 40/.test(text)) {
      if (/6\.00-9/.test(text)) {
        return PRODUCT_IMAGES.forklift6009Tire;
      }
      return PRODUCT_IMAGES.forkliftSolidTire;
    }
    if (
      /UTILITAIRE|VANC|VAN CONTACT|195 R1|195\/75|185\/75|175\/65 R 14 C|225\/75|165\/70 R14C|R16C|R15C|R14C/.test(
        text
      )
    ) {
      if (/R\s*16C\b/.test(text)) {
        if (/225\/75/.test(text)) {
          return PRODUCT_IMAGES.van22575R16cHeavy;
        }
        if (/185\/75/.test(text)) {
          return PRODUCT_IMAGES.van18575R16cTire;
        }
        return PRODUCT_IMAGES.vanR16cHeavyTire;
      }
      if (/VANC|VAN CONTACT/.test(text)) {
        if (/195\s*R15C/.test(text)) {
          return PRODUCT_IMAGES.van195R15cTire;
        }
        return PRODUCT_IMAGES.vanContact100Tire;
      }
      if (/195\s*R14C/.test(text)) {
        return PRODUCT_IMAGES.van195R14cTire;
      }
      return PRODUCT_IMAGES.vanCommercialTire;
    }
    if (/POIDS LOURD|325\/95|315\/80|12\.00 R 24|22\.5/.test(text)) {
      if (/315\/80/.test(text)) {
        return PRODUCT_IMAGES.truck31580SteerTire;
      }
      return PRODUCT_IMAGES.heavyTruckTire;
    }
    if (/4X4|SUV|CROSS ?CONTACT|CCATR|CCLX2|265\/|255\/|235\/65|215\/80|205\/80/.test(text)) {
      if (/CROSS ?CONTACT|CCATR|ATR|CCLX2/.test(text)) {
        if (/\/80\b/.test(text)) {
          if (/215\/80/.test(text)) {
            return PRODUCT_IMAGES.suvAtr21580R15;
          }
          return PRODUCT_IMAGES.suvOffroad80Tire;
        }
        if (/CCLX2/.test(text)) {
          return PRODUCT_IMAGES.suvCclx225570R16;
        }
        return PRODUCT_IMAGES.suvAllTerrainTire;
      }
      if (/R\s*1[78]\b/.test(text)) {
        if (/235\/65/.test(text)) {
          return PRODUCT_IMAGES.suvPc523565R17;
        }
        return PRODUCT_IMAGES.suvR17R18LuxuryTire;
      }
      if (/265\/70/.test(text)) {
        return PRODUCT_IMAGES.suvHt26570R16;
      }
      return PRODUCT_IMAGES.suvHighwayHtTire;
    }
    if (/R\s*1[678]\b|EC6|PC5|PC6|ULTRA CONTACT/.test(text)) {
      if (/\bXL\b/.test(text)) {
        if (/R\s*17\b/.test(text)) {
          if (/205\/45/.test(text)) {
            return PRODUCT_IMAGES.r1720545Pc6Tire;
          }
          return PRODUCT_IMAGES.sportR17AlloyTire;
        }
        if (/215\/60/.test(text)) {
          return PRODUCT_IMAGES.r1621560XlTire;
        }
        return PRODUCT_IMAGES.xlSportR16R17Tire;
      }
      if (/\b\d{2}\s*V\b/.test(text)) {
        if (/195\/55/.test(text)) {
          return PRODUCT_IMAGES.r1619555SportTire;
        }
        return PRODUCT_IMAGES.r16VUltracontactTire;
      }
      if (/205\/60/.test(text)) {
        return PRODUCT_IMAGES.r1620560Sl3Tire;
      }
      return PRODUCT_IMAGES.tourismeSportTire;
    }
    if (/R\s*15\b/.test(text)) {
      if (/\bXL\b/.test(text)) {
        if (/185\/65\s*R\s*15/.test(text)) {
          return PRODUCT_IMAGES.r1518565XlTire;
        }
        if (/195\/65\s*R\s*15/.test(text)) {
          return PRODUCT_IMAGES.r15XlHighloadTire;
        }
        if (/185\/60/.test(text)) {
          return PRODUCT_IMAGES.r1518560XlTire;
        }
        return PRODUCT_IMAGES.tourismeXlR15Tire;
      }
      if (/\b\d{2}\s*V\b/.test(text)) {
        if (/195\/55/.test(text)) {
          return PRODUCT_IMAGES.r1519555SportTire;
        }
        if (/205\/65/.test(text)) {
          return PRODUCT_IMAGES.r1520565VTire;
        }
        return PRODUCT_IMAGES.wideR15SpeedVTire;
      }
      if (/215\/65/.test(text)) {
        return PRODUCT_IMAGES.r1521565HTire;
      }
      return PRODUCT_IMAGES.sedanR15Tire;
    }
    if (/R\s*13\b/.test(text)) {
      if (/\b(145|155)\//.test(text)) {
        if (/145\/80/.test(text)) {
          return PRODUCT_IMAGES.r1314580Tire;
        }
        if (/155\/70/.test(text)) {
          return PRODUCT_IMAGES.r1315570Tire;
        }
        return PRODUCT_IMAGES.economyR13NarrowTire;
      }
      if (/175\/70/.test(text)) {
        return PRODUCT_IMAGES.r1317570Tire;
      }
      if (/165\/65/.test(text)) {
        return PRODUCT_IMAGES.r1316565Tire;
      }
      return PRODUCT_IMAGES.compactR13Tire;
    }
    if (/\/80\s*R\s*14\b/.test(text)) {
      if (/175\/80/.test(text)) {
        return PRODUCT_IMAGES.r1417580Tire;
      }
      if (/\bTL\b|18580-14TL/.test(text)) {
        return PRODUCT_IMAGES.r1418580TlTire;
      }
      return PRODUCT_IMAGES.touringR1480Tire;
    }
    if (/\b\d{2}\s*H\b/.test(text)) {
      if (/185\/65/.test(text)) {
        return PRODUCT_IMAGES.r1418565HTire;
      }
      return PRODUCT_IMAGES.r14HTouringTire;
    }
    if (/165\/65/.test(text)) {
      return PRODUCT_IMAGES.r1416565Cl2Tire;
    }
    return PRODUCT_IMAGES.tourismeTire;
  }

  if (cat === 'Liquides') {
    if (/SHAMPOING/.test(text)) {
      return PRODUCT_IMAGES.carShampooBottle;
    }
    if (/EAU DEMINERALISEE|DÉMINÉRALISÉE/.test(text)) {
      return PRODUCT_IMAGES.demineralizedWater1l;
    }
    if (/LAVE GLACE|ENTRETIEN/.test(text)) {
      if (/5\s*L\b/.test(text)) {
        return PRODUCT_IMAGES.laveGlace5lBlue;
      }
      return PRODUCT_IMAGES.autoCareLiquids;
    }
    if (/24\s*L\b|-20°C/.test(text)) {
      return PRODUCT_IMAGES.coolant24lDrum;
    }
    if (/G13/.test(text)) {
      if (/2\s*L(?:ITRES?)?\b/.test(text)) {
        return PRODUCT_IMAGES.glaceolG13Violet2l;
      }
      return PRODUCT_IMAGES.glaceolG13Violet;
    }
    if (/G12/.test(text)) {
      if (/2\s*L(?:ITRES?)?\b/.test(text)) {
        return PRODUCT_IMAGES.glaceolG12Pink2l;
      }
      return PRODUCT_IMAGES.coolantG12G13;
    }
    if (/2\s*L\b/.test(text)) {
      return PRODUCT_IMAGES.glaceolGreen2lBottle;
    }
    return PRODUCT_IMAGES.coolantGlaceol;
  }

  if (cat === 'GPL & Butane') {
    if (/MASQUE/.test(text)) {
      return PRODUCT_IMAGES.safetyMask066;
    }
    if (/RECHAUD|RÉCHAUD|POP-1|APPAREILS GAZ/.test(text)) {
      return PRODUCT_IMAGES.gasStovePop1;
    }
    if (/POLYVANNE|D\.315/.test(text)) {
      return PRODUCT_IMAGES.lpgPolyvanneD315;
    }
    if (/FILTRE POUR DETENDEUR|GPL SEQ/.test(text)) {
      return PRODUCT_IMAGES.lpgSeqInlineFilter;
    }
    if (/CARTOUCHE FILTRE/.test(text)) {
      return PRODUCT_IMAGES.lpgFilterCartridge;
    }
    if (/POCHETTE|REVISION|RÉVISION/.test(text)) {
      return PRODUCT_IMAGES.lpgOverhaulGasketKit;
    }
    if (/ROBINET DETENDEUR|DECLANCHEUR|DÉCLENCHEUR|SECURITE|SÉCURITÉ/.test(text)) {
      return PRODUCT_IMAGES.lpgSafetyRegulatorValve;
    }
    if (/INVERSEUR/.test(text)) {
      return PRODUCT_IMAGES.lpgGasChangeover;
    }
    if (/DETENDEUR BUTANE|DÉTENDEUR BUTANE/.test(text)) {
      return PRODUCT_IMAGES.butaneRegulatorHome;
    }
    if (/06\s*KG|6\s*KG|B06/.test(text)) {
      if (/VALVE/.test(text)) {
        return PRODUCT_IMAGES.gas6kgWithValve;
      }
      return PRODUCT_IMAGES.gasCylinder6kg;
    }
    return PRODUCT_IMAGES.butaneCylinder;
  }

  if (cat === 'Batteries') {
    if (/HUMIDE|63\s*AH/.test(text)) return PRODUCT_IMAGES.batteryWet63ah;
    if (/110\s*AH/.test(text)) return PRODUCT_IMAGES.batteryDry110ahKit;
    if (/200\s*AH|POIDS LOURD/.test(text)) return PRODUCT_IMAGES.batteryHeavy200ah;
    if (/36\s*AH/.test(text)) return PRODUCT_IMAGES.batteryDry36ahCompact;
    if (/75\s*AH/.test(text)) return PRODUCT_IMAGES.batteryDry75ahKit;
    return PRODUCT_IMAGES.batteryKit;
  }
  if (cat === 'Carburants') {
    if (/SANS PLOMB|SP95/.test(text)) return PRODUCT_IMAGES.fuelEssenceNozzle;
    if (/GAS OIL|DIESEL|CARB-GO/.test(text)) return PRODUCT_IMAGES.fuelGasoilNozzle;
    return PRODUCT_IMAGES.fuelStation;
  }

  return getCategoryImage(cat);
}

export function getProductImage(
  product: Pick<Product, 'cat'> & Partial<Pick<Product, 'nom' | 'sub' | 'ref' | 'image'>>
): string {
  const custom = product.image?.trim();
  if (
    custom &&
    !custom.includes('/src/assets/images/produit_') &&
    !BUILT_IN_IMAGE_SET.has(custom)
  ) {
    return custom;
  }
  return resolveProductImage(product);
}

export function extractProductSpecBadge(nom: string, cat: string): string | null {
  const upper = (nom || '').toUpperCase().trim();
  if (!upper) return null;

  if (cat === 'Carburants') {
    if (upper.includes('SANS PLOMB')) return 'SP95';
    if (upper.includes('GAS OIL')) return 'DIESEL';
  }

  if (cat === 'Pneumatiques') {
    const metric = upper.match(/\b(\d{3}\/\d{2}\s*R\s*\d{2}(?:\.\d+)?C?)\b/);
    if (metric) return metric[1].replace(/\s+/g, ' ');
    const util = upper.match(/\b(\d{3}\s*R\d{2}C)\b/);
    if (util) return util[1];
    const ind = upper.match(/\b(\d\.\d{2}-\d{1,2})\b/);
    if (ind) return ind[1];
    if (upper.includes('FLAP')) return 'FLAP 6.00-9';
  }

  if (cat === 'Batteries') {
    const ah = upper.match(/(\d{2,3}\s*AH)/);
    if (ah) return ah[1];
  }

  if (cat === 'Lubrifiants') {
    const visc = upper.match(/\b(\d{1,2}\s*W\s*-?\s*\d{2})\b/);
    if (visc) return visc[1].replace(/\s+/g, '');
    const atf = upper.match(/ATF\s*(\d{4})/);
    if (atf) return `ATF ${atf[1]}`;
    const tiska = upper.match(/TISKA\s*\(?(\d{2})\)?/);
    if (tiska) return `ISO ${tiska[1]}`;
    if (upper.includes('FODDA 320')) return 'ISO 320';
    if (upper.includes('EP SAE 90')) return 'SAE 90';
    if (upper.includes('SAE 10 W')) return 'SAE 10W';
    if (upper.includes('40')) return 'SAE 40';
    if (upper.includes('EP2')) return 'EP2';
    if (upper.includes('RECUP')) return 'RÉCUP';
  }

  if (cat === 'Liquides') {
    const gSpec = upper.match(/\b(G1[23])\b/);
    const vol = upper.match(/(\d{1,2})\s*L(?:ITRES?)?\b/);
    if (gSpec && vol) return `${gSpec[1]} · ${vol[1]}L`;
    if (vol) return `${vol[1]}L`;
  }

  if (cat === 'GPL & Butane') {
    if (upper.includes('POP-1')) return 'POP-1';
    if (upper.includes('B13')) return 'B13 · 13 KG';
    if (upper.includes('06 KG') && upper.includes('VALVE')) return '06 KG · VALVE';
    if (upper.includes('06 KG')) return '06 KG · ROBINET';
    if (upper.includes('MASQUE')) return 'MASQUE 066';
    if (upper.includes('D.315')) return 'Ø315 mm';
    if (upper.includes('INVERSEUR')) return 'DOUBLE';
    if (upper.includes('SECURITE')) return 'SÉCURITÉ';
    if (upper.includes('FILTRE')) return 'FILTRE GPL';
  }

  return null;
}
