import { MerchantPanel } from "./MerchantPanel";
import sprMountain from "@/assets/map/spr-mountain.png";
import texGrass from "@/assets/map/tex-grass.jpg";
import texRock from "@/assets/map/tex-rock.jpg";
import texWater from "@/assets/map/tex-water.jpg";
import texSand from "@/assets/map/tex-sand.jpg";
import texDirt from "@/assets/map/tex-dirt.jpg";
import sprTrees from "@/assets/map/spr-trees.png";
import { isSandboxMode } from "@/hooks/useSandboxMode";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, Castle, Check, Factory, Flag, Gem, Grid3x3, Home, Landmark, Layers3, Loader2, Minus, Plus, Route as RouteIcon, Shield, Store, Trees, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";

import { dispatchCommand } from "@/lib/commands";
import { rasterizeTerrain, type TerrainQuad, type TerrainSprite, type TerrainRaster } from "@/lib/terrainRaster";
import { mapVisualVariation, polishedTerrainTint, polishedTerrainTintAlpha } from "@/lib/mapVisualPolish";
import { mapCameraTransform, pinchMapCameraAt, zoomMapCameraAt } from "@/lib/mapCamera";
import { completeParcelTerrain } from "@/lib/parcelTerrainFallback";
import { walledUrbanParcels } from "@/lib/cityWalls";
import { gridDistance, projectCell, squareDiamondPoints } from "@/lib/mapTopology";
import { parcelClaimCost, POPULATION_PER_SLOT, TILE_PARCEL_COLS, TILE_PARCEL_ROWS, armyParcelFootprint, armyCampParcels, fallbackArmyParcel, riverChannelCells, generateTileParcels, type TileParcelSpec } from "@/lib/tileParcels";
import { tileInfrastructureLevel } from "@/lib/tileInfrastructure";
import { CARDINAL_STEPS, areSubRoadNeighbours, macroPathFromSubRoad, subRoadDetour, subRoadPathBetween, tileRoadCells, type RoadStep, type SubRoadCell } from "@/lib/tileRoads";
import { parcelTransport } from "../../../supabase/functions/_shared/ruralSites";
import { cityCatchmentRadius, nodeCatchmentRadius } from "@/lib/roadCatchment";
import { useIsMobile } from "@/hooks/use-mobile";
import MapEditorSvgLayer from "@/components/map/editor/MapEditorSvgLayer";
import MapEditorPanels from "@/components/map/editor/MapEditorPanels";
import { useMapEditor, type EditorParcel, type MicroInfo } from "@/components/map/editor/useMapEditor";
import MicroResourcePanel from "@/components/map/MicroResourcePanel";
import RuralVillageMapPanel from "@/components/map/RuralVillageMapPanel";
import { regionalSettlements } from "../../../supabase/functions/_shared/regionalSettlementEconomy";
import FarmFieldPanel from "@/components/map/FarmFieldPanel";
import FoodSpecializationPanel from "@/components/map/FoodSpecializationPanel";
import CropPlantPanel from "@/components/map/CropPlantPanel";
import SiegePanel, { type SiegeMapView } from "@/components/map/SiegePanel";
import FieldBattlePanel, { type FieldBattleView, type FieldBattleClick } from "@/components/map/FieldBattlePanel";
import { FORMATIONS as FB_FORMATIONS, FORMATION_INFO as FB_FORMATION_INFO, normalizeFormation as fbNormalizeFormation } from "../../../supabase/functions/_shared/fieldBattle";
import { ArmySquad, ArmyStandard, squadKind } from "@/components/map/ArmySquad";
import ArmyMoveOverlay from "./ArmyMoveOverlay";
import BattleAttackEffects from "./BattleAttackEffects";
import { MICRO_RESOURCE_LABEL } from "../../../supabase/functions/_shared/microResources";
import { ATLAS_KINDS, atlasColor, microAtlasCell } from "@/lib/resourceAtlas";
import { microSiteReason } from "../../../supabase/functions/_shared/microResources";
import { MAX_MEN_PER_MICRO, MOVE_BUDGET, MICRO_PER_TILE, microKey, microOf, planMicroRoute, tileOfMicro, type Micro, type MicroTerrain } from "../../../supabase/functions/_shared/microMovement";
import BuildingDetailSheet, { type BuildingTarget } from "@/components/map/BuildingDetailSheet";
import TradeCorridorSheet from "@/components/map/TradeCorridorSheet";
import CityEconomyBrief from "@/components/map/CityEconomyBrief";
import { templateSiteRole, depositSurveyReason } from "../../../supabase/functions/_shared/ruralSites";
import MacroTerritoryPanel, { type MacroSurveySnapshot } from "@/components/map/MacroTerritoryPanel";
import MapDetailWindow, { type MapDetailSection } from "@/components/map/MapDetailWindow";
import { parcelPotential } from "../../../supabase/functions/_shared/parcelEconomy";
import { terrainReason } from "../../../supabase/functions/_shared/terrainSuitability";
import spriteFarmstead from "@/assets/map/node-farmstead.png";
import spriteWorkshop from "@/assets/map/node-workshop.png";
import spriteGuardPost from "@/assets/map/node-guard-post.png";
import spriteTradePost from "@/assets/map/node-trade-post.png";
import spriteRiverWharf from "@/assets/map/node-river-wharf.png";
import spriteHamlet from "@/assets/map/node-hamlet.png";
import spriteFortress from "@/assets/map/node-fortress.png";
import spritePort from "@/assets/map/node-port.png";
import spriteShrine from "@/assets/map/node-shrine.png";
import spriteMine from "@/assets/map/node-mine.png";
import spriteRuin from "@/assets/map/node-ruin.png";
import buildResidential from "@/assets/map/build-residential.png";
import buildCulture from "@/assets/map/build-culture.png";
import buildInfrastructure from "@/assets/map/build-infrastructure.png";
import buildMilitary from "@/assets/map/build-military.png";
import buildArena from "@/assets/map/build-arena.png";
import buildBardsHouse from "@/assets/map/build-bards-house.png";
import buildTemple from "@/assets/map/build-temple.png";
import buildTheatre from "@/assets/map/build-theatre.png";
import buildMonastery from "@/assets/map/build-monastery.png";
import buildLibrary from "@/assets/map/build-library.png";
import buildCourthouse from "@/assets/map/build-courthouse.png";
import buildStadium from "@/assets/map/build-stadium.png";
import buildSmithy from "@/assets/map/build-smithy.png";
import buildManufactory from "@/assets/map/build-manufactory.png";
import buildMint from "@/assets/map/build-mint.png";
import buildSawmill from "@/assets/map/build-sawmill.png";
import buildGlassworks from "@/assets/map/build-glassworks.png";
import buildGranary from "@/assets/map/build-granary.png";
import buildMarket from "@/assets/map/build-market.png";
import buildAqueduct from "@/assets/map/build-aqueduct.png";
import buildSewer from "@/assets/map/build-sewer.png";
import buildBaths from "@/assets/map/build-baths.png";
import buildBridge from "@/assets/map/build-bridge.png";
import buildRoad from "@/assets/map/build-road.png";
import buildWell from "@/assets/map/build-well.png";
import buildWalls from "@/assets/map/build-walls.png";
import buildRidingSchool from "@/assets/map/build-riding-school.png";
import buildBarracks from "@/assets/map/build-barracks.png";
import buildSiegeWorkshop from "@/assets/map/build-siege-workshop.png";
import buildWatchtower from "@/assets/map/build-watchtower.png";
import buildShootingRange from "@/assets/map/build-shooting-range.png";
import buildHeadquarters from "@/assets/map/build-headquarters.png";
import buildQuarry from "@/assets/map/build-quarry.png";


const NODE_SPRITE: Record<string, string> = {
  farmstead: spriteFarmstead, workshop: spriteWorkshop, guard_post: spriteGuardPost,
  trade_post: spriteTradePost, river_wharf: spriteRiverWharf,
  fortress: spriteFortress, port: spritePort, trade_hub: spriteTradePost,
  village_cluster: spriteHamlet, neutral_settlement: spriteHamlet,
  shrine: spriteShrine, religious_center: spriteShrine, ruin: spriteRuin,
  resource_outpost: spriteMine, resource_node: spriteMine,
};
const nodeSprite = (node: { node_type: string; node_subtype: string | null }) =>
  NODE_SPRITE[node.node_subtype || ""] || NODE_SPRITE[node.node_type] || spriteHamlet;

/** Buildable subnodes — costs mirror SUBNODE_DEFS in command-dispatch. */
type SubnodeOption = { key: string; label: string; gold: number; production: number; hint: string };
const SUBNODE_OPTIONS: SubnodeOption[] = [
  { key: "farmstead", label: "Produkční dvůr", gold: 35, production: 45, hint: "+4 zásoby" },
  { key: "workshop", label: "Řemeslná dílna", gold: 45, production: 55, hint: "+5 produkce" },
  { key: "guard_post", label: "Strážnice", gold: 50, production: 65, hint: "kontrola pole" },
  { key: "trade_post", label: "Obchodní stanice", gold: 70, production: 40, hint: "+5 bohatství" },
  { key: "river_wharf", label: "Říční překladiště", gold: 80, production: 60, hint: "říční obchod" },
];


/**
 * Painted picture for a building or district.
 *
 * Keywords match only at the START of a word (so "pevnost" no longer reads as
 * "most" and "Dokonalost" no longer reads as "dok"), and the longest matching
 * keyword wins, so specific names beat generic ones. Category is the fallback.
 */
const BUILD_KEYWORD_SPRITE: Array<[string, string[]]> = [
  [buildArena, ["arén", "arena", "amfiteát", "kolose", "kolize", "gladiát"]],
  [buildBardsHouse, ["bard", "pěvec", "pěvc", "hudeb", "loutn"]],
  [buildTemple, ["chrám", "katedrál", "svatyn", "bazilik", "oltář", "mauzole", "hřbitov", "kaple"]],
  [buildTheatre, ["divadl", "odeon", "scén"]],
  [buildMonastery, ["klášter", "opatstv", "poustev", "konvent"]],
  [buildLibrary, ["knihovn", "univerz", "akademi", "škol", "písař", "archiv", "skript", "observat"]],
  [buildCourthouse, ["soud", "radnic", "úřad", "kancelář", "palác", "sněm", "kuri"]],
  [buildStadium, ["stadion", "cirk", "závodišt", "hipodr", "hřišt"]],
  [buildSmithy, ["kovárn", "kovář", "hut", "slévárn", "výheň", "zbrojíř"]],
  [buildManufactory, ["manufaktur", "dílna", "dílny", "tkaln", "přádeln", "barvírn", "koželuž", "pivovar", "lihovar", "papírn"]],
  [buildMint, ["mincovn", "banka", "bankov", "pokladn", "penězom", "směnárn"]],
  [buildSawmill, ["pila", "pily", "dřevo", "řezb", "truhl", "mlýn", "lesnic"]],
  [buildGlassworks, ["sklárn", "sklo", "hrnčí", "keramik", "cihel", "vápenk"]],
  [buildGranary, ["sýpk", "špýchar", "sklad", "obiln", "silo", "pekárn"]],
  [buildMarket, ["tržišt", "trh", "trhy", "obchod", "celnic", "bazar", "krám", "hostinec", "hospod", "krčm", "tavern"]],
  [buildAqueduct, ["akvadukt", "vodovod", "vodní věž"]],
  [buildSewer, ["kanalizac", "stok", "latrín"]],
  [buildBaths, ["lázn", "lázeň", "terma", "kúpel", "špitál", "nemocnic", "lékárn", "hospic"]],
  [buildBridge, ["most", "mostek", "lávka", "brod"]],
  [buildRoad, ["silnic", "cesta", "cesty", "dlážd", "dlážd", "stezk"]],
  [buildWell, ["studn", "cistern", "vodojem", "fontán", "kašna"]],
  [buildWalls, ["hradb", "bašt", "opevněn", "palisád", "brána", "válec"]],
  [buildRidingSchool, ["jízd", "stáj", "koň", "kon", "maneg"]],
  [buildBarracks, ["kasárn", "zbrojnic", "výcvik", "arzenál", "posádk"]],
  [buildSiegeWorkshop, ["obléhac", "obléh", "katapult", "balist", "beran"]],
  [buildWatchtower, ["věž", "strážn", "hláska", "maják", "rozhledn"]],
  [buildShootingRange, ["střelnic", "lukostřel", "kušen"]],
  [buildHeadquarters, ["velitelstv", "generál", "štáb", "citadel", "pevnost", "tvrz", "donjon"]],
  [buildQuarry, ["lom", "kamenolom", "pískovn"]],
  [spriteMine, ["důl", "dolu", "šacht", "ruda", "rudn", "těžb", "sůl", "solivar"]],
  [spriteFarmstead, ["farm", "vinice", "vinohrad", "vinař", "ryb", "statek", "dvůr", "pole", "polnost", "sad", "pastvin", "chmeln", "ovčín", "kravín"]],
  [spritePort, ["přístav", "dok", "loděnic", "molo", "kotvišt", "překlad"]],
  [buildResidential, ["čtvrť", "obytn", "domy", "kolonie", "předmě", "nájem", "sirotč", "ubytov", "insul"]],
];
/** Flattened, longest-keyword-first so specific names win over short generic ones. */
const BUILD_NAME_SPRITE: Array<[RegExp, string]> = BUILD_KEYWORD_SPRITE
  .flatMap(([sprite, keywords]) => keywords.map(keyword => ({ sprite, keyword })))
  .sort((a, b) => b.keyword.length - a.keyword.length)
  .map(({ sprite, keyword }) => [
    new RegExp(`(^|[^\\p{L}])${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "iu"),
    sprite,
  ] as [RegExp, string]);
/** Terrain a new settlement may be founded on — mirrors the server rule in FOUND_CITY. */
const CITY_ALLOWED_BIOMES = ["plains", "hills", "forest", "swamp"];

const CATEGORY_SPRITE: Record<string, string> = {
  economic: spriteWorkshop, cultural: buildCulture, infrastructure: buildInfrastructure,
  military: buildMilitary, residential: buildResidential,
};
const buildSprite = (name: string, category?: string) =>
  BUILD_NAME_SPRITE.find(([pattern]) => pattern.test(name))?.[1]
  || CATEGORY_SPRITE[category || ""] || spriteHamlet;
const BUILD_CATEGORY_LABEL: Record<string, string> = {
  economic: "Hospodářství", cultural: "Kultura a víra", infrastructure: "Infrastruktura",
  military: "Vojenství", residential: "Bydlení", administrative: "Správa", ostatní: "Ostatní",
};
const LAND_USE_SPRITE: Record<string, string> = {
  residential: buildResidential, commercial: spriteTradePost, industrial: spriteWorkshop,
  military: buildMilitary, sacred: spriteShrine, civic: buildCulture,
  infrastructure: buildInfrastructure, agricultural: spriteFarmstead,
};
/** Sprites for the production district families shown in the build panel. */
const DISTRICT_SPRITE: Record<string, string> = {
  farm_belt: spriteFarmstead, craft_row: spriteWorkshop, manufactory_yard: buildInfrastructure,
  depot_quarter: spriteTradePost, arsenal_quarter: buildMilitary,
};


/** District families live in a shared catalogue so the server validates the same numbers. */
import { PRODUCTION_PER_RESIDENTIAL, availableDistrictBlueprints, type DistrictBlueprint } from "@/lib/cityDistricts";
import { DEMAND_BASKETS } from "@/lib/goodsCatalog";
import { BuildCatalogPanel } from "@/components/map/BuildCatalogPanel";
import { useManagementReport } from "@/hooks/useManagementReport";
import { indexParcelProducers, parcelZeroReason, macroSummary } from "@/lib/parcelActual";
import { parcelBenefit } from "@/lib/parcelDisplay";



interface Props {
  sessionId: string;
  playerName: string;
  currentTurn?: number;
  onCityClick?: (cityId: string) => void;
  gridKind?: "hex6" | "square4";
  onDetailOpenChange?: (open: boolean) => void;
  resetSignal?: number;
  citiesVersion?: string;
  /** Admin map editor: edits become a local draft over this very map; game clicks are suspended. */
  editorActive?: boolean;
  onEditorClose?: () => void;
  worldName?: string;
}

type Tile = { id: string; q: number; r: number; grid_x: number | null; grid_y: number | null; province_id: string | null; biome_family: string; owner_player: string | null; mean_height: number | null; is_passable: boolean; has_river: boolean | null; river_direction: string | null; coastal: boolean | null };
/**
 * Terrain sub-biomes and building templates never change during play, so they are
 * fetched once per world and reused across turn/player changes and remounts.
 * Failed reads are not cached, so the next load retries.
 */
const staticTerrainCache = new Map<string, Promise<{ subBiomes: { data: any[] | null }; templates: { data: any[] | null } }>>();
function loadStaticTerrain(sessionId: string) {
  let hit = staticTerrainCache.get(sessionId);
  if (!hit) {
    hit = Promise.all([
      supabase.from("tile_parcels").select("grid_x, grid_y, parcel_index, parcel_x, parcel_y, sub_biome").eq("session_id", sessionId).limit(40000),
      supabase.from("building_templates").select("id, name, category, description, cost_wealth, cost_wood, cost_stone, cost_iron, build_turns, effects, max_level, level_data").order("category").order("name"),
    ]).then(([subBiomes, templates]) => {
      if (subBiomes.error || templates.error || !(subBiomes.data?.length)) staticTerrainCache.delete(sessionId);
      return { subBiomes: { data: subBiomes.data }, templates: { data: templates.data } };
    });
    staticTerrainCache.set(sessionId, hit);
  }
  return hit;
}

type StoredSubBiome = { grid_x: number; grid_y: number; parcel_index: number; parcel_x: number; parcel_y: number; sub_biome: string };
type City = { id: string; name: string; province_q: number; province_r: number; grid_x: number | null; grid_y: number | null; owner_player: string; settlement_level: string; population_total: number; housing_capacity: number; development_level: number; birth_rate: number; death_rate: number; migration_pressure: number; founded_parcel_index: number | null };
type HexPopulation = { q: number; r: number; carrying_capacity: number; rural_population: number; mobile_population: number; last_resolved_turn: number };
type Node = { id: string; name: string; hex_q: number; hex_r: number; grid_x: number | null; grid_y: number | null; node_type: string; node_tier: string; node_subtype: string | null; city_id: string | null; controlled_by: string | null; production_output: number; wealth_output: number; food_value: number; parcel_index: number | null; upgrade_level: number | null; infrastructure_level: number | null };
type Army = { id: string; name: string; hex_q: number; hex_r: number; grid_x: number | null; grid_y: number | null; player_name: string; soldiers: number; morale: number; unit_count: number; power: number; stance: string; formation_type: string; battle_formation?: string | null; assignment: string; moved_this_turn: boolean; parcel_index: number | null };
/** Stored paths come as "x,y" strings, [x,y] pairs or objects — all three are valid. */
type PathCell = string | [number, number] | { x?: number; y?: number; q?: number; r?: number };
type Route = { route_id: string | null; path_cells: PathCell[] | null; hex_path: PathCell[] | null; transport_modes?: string[] | null };
/** One economic movement along a corridor, kept for the click-through detail. */
type FlowRow = {
  id: string; corridor: string; layer: "goods" | "baskets"; label: string;
  sourceCityId: string | null; targetCityId: string | null; sourcePlayer: string | null; targetPlayer: string | null;
  volume: number; value: number; modes: string[];
};
type ParcelContent = { id: string; parcel_id: string; entity_type: string; entity_id: string; slots_used: number };
type TileInfrastructure = { id: string; grid_x: number; grid_y: number; owner_player: string; level: number; target_level: number | null; status: string; progress: number };
type RoadSegment = { id: string; project_id: string | null; owner_player: string; from_x: number; from_y: number; to_x: number; to_y: number; level: number; status: string; progress: number; capacity: number; utilization: number; maintenance: number; bridge_count: number; sub_path_cells: SubRoadCell[] };
type RoadProject = { id: string; owner_player: string; level: number; status: string; progress: number; path_cells: Array<{ x: number; y: number }>; sub_path_cells: SubRoadCell[]; bridge_count: number; cost_gold: number; cost_production: number };
type BuildingTemplate = { id: string; name: string; category: string; description: string; cost_wealth: number; cost_wood: number; cost_stone: number; cost_iron: number; build_turns: number; effects: unknown; max_level: number; level_data: unknown };
type ConstructionEntity = { id: string; name: string; category?: string | null; status: string; build_started_turn: number; build_duration: number; completed_turn: number | null; parcel_id: string | null };
/** A city district — either housing or a workshop pointed at one demand basket. */
type CityDistrict = {
  id: string; city_id: string; name: string; status: string; district_type: string;
  basket_key: string | null; basket_output: number; is_staffed: boolean; population_capacity: number; parcel_id: string | null;
};

/** One of the 36 sub-parcels of a map cell — the only city land model. */
type TileParcel = {
  id: string; grid_x: number; grid_y: number; parcel_index: number; parcel_x: number; parcel_y: number;
  sub_biome: string; elevation: number; buildable: boolean; build_cost_multiplier: number;
  capacity_slots: number; status: string; land_use: string | null; city_id: string | null; owner_player: string | null;
  claim_kind?: "urban" | "worked" | null; region_name?: string | null;
};

const NODE_STYLE: Record<string, { landUse: string; accent: string; walled: boolean; houses: number; label: string }> = {
  fortress: { landUse: "military", accent: "var(--map-city-rival)", walled: true, houses: 2, label: "pevnost" },
  port: { landUse: "infrastructure", accent: "var(--map-route)", walled: false, houses: 2, label: "přístav" },
  trade_hub: { landUse: "commercial", accent: "var(--map-route)", walled: false, houses: 3, label: "obchodní uzel" },
  village_cluster: { landUse: "residential", accent: "var(--map-city-own)", walled: false, houses: 4, label: "vesnice" },
  neutral_settlement: { landUse: "residential", accent: "var(--map-marker-edge)", walled: false, houses: 3, label: "neutrální osada" },
  shrine: { landUse: "sacred", accent: "var(--map-focus)", walled: false, houses: 1, label: "svatyně" },
  religious_center: { landUse: "sacred", accent: "var(--map-focus)", walled: true, houses: 2, label: "duchovní centrum" },
  ruin: { landUse: "open", accent: "var(--map-mountain-edge)", walled: false, houses: 1, label: "ruina" },
  resource_outpost: { landUse: "industrial", accent: "var(--map-city-own)", walled: false, houses: 2, label: "výrobní stanice" },
  resource_node: { landUse: "industrial", accent: "var(--map-marker-edge)", walled: false, houses: 1, label: "zdrojové ložisko" },
};

const TILE_SIZE = 42;
const TERRAIN_TEX: Record<string, string> = {
  sea: texWater, plains: texGrass, grassland: texGrass, hills: texGrass, swamp: texGrass,
  forest: texGrass, dense_forest: texGrass, mountains: texRock, mountain: texRock, tundra: texRock, desert: texSand,
};
const SUB_TEX_BY_VAR: Record<string, string> = {
  "--map-plains": texGrass, "--map-plains-edge": texGrass, "--map-hills": texGrass, "--map-hills-edge": texRock,
  "--map-mountain": texRock, "--map-mountain-edge": texRock, "--map-forest": texGrass, "--map-water": texWater,
  "--map-water-edge": texSand, "--map-swamp": texGrass, "--map-swamp-edge": texGrass, "--map-desert": texSand,
  "--map-desert-edge": texSand, "--map-tundra": texRock, "--map-tundra-edge": texRock,
};
const texId = (href: string) => `tex-${href.split("/").pop()?.split(".")[0]}`;
const subBiomeTex = (subBiome: string) => {
  const v = (SUB_BIOME_COLOR[subBiome] || "").match(/var\((--[\w-]+)\)/)?.[1];
  return v ? SUB_TEX_BY_VAR[v] : undefined;
};
const TERRAIN_TINT: Record<string, string> = { forest: "var(--map-forest)", dense_forest: "var(--map-forest)", hills: "var(--map-hills)", swamp: "var(--map-swamp)" };
const BIOMES: Record<string, [string, string]> = {
  sea: ["var(--map-water)", "var(--map-water-edge)"], plains: ["var(--map-plains)", "var(--map-plains-edge)"],
  grassland: ["var(--map-plains)", "var(--map-plains-edge)"], forest: ["var(--map-forest)", "var(--map-forest-edge)"],
  dense_forest: ["var(--map-forest)", "var(--map-forest-edge)"], hills: ["var(--map-hills)", "var(--map-hills-edge)"],
  mountains: ["var(--map-mountain)", "var(--map-mountain-edge)"], mountain: ["var(--map-mountain)", "var(--map-mountain-edge)"],
  desert: ["var(--map-desert)", "var(--map-desert-edge)"], swamp: ["var(--map-swamp)", "var(--map-swamp-edge)"],
  tundra: ["var(--map-tundra)", "var(--map-tundra-edge)"],
};

const SUB_BIOME_LABEL: Record<string, string> = {
  fertile_flat: "úrodná rovina", grassland: "pastvina", hillock: "pahorek", boggy_dip: "mokrá sníženina",
  dry_flat: "vyprahlá rovina", gravel_rise: "štěrkový hřbet", dense_forest: "hustý les", clearing: "průsek",
  creek_bank: "břeh potoka", ridge_woods: "lesnatý hřeben", thick_canopy: "neprostupný prales", terrace: "terasa",
  saddle: "sedlo", steep_slope: "prudký svah", sheltered_hollow: "chráněná úžlabina", crag: "skalní stěna",
  mountain_shelf: "horská police", pass_floor: "dno průsmyku", sand_flat: "písečná plošina", dune: "duna",
  rocky_patch: "kamenitá plocha", oasis_edge: "okraj oázy", frozen_flat: "zmrzlá rovina",
  permafrost_rise: "permafrostový hřbet", reed_marsh: "rákosiště", raised_bank: "vyvýšený břeh",
  fertile_silt: "úrodné nánosy", shore: "pobřeží", harbour_flat: "přístavní rovina", cliff_edge: "útes",
  open_water: "otevřená voda", river_bank: "břeh řeky", river_channel: "řečiště", lake: "jezero", open_ground: "otevřená zem", shallow_dip: "mírná sníženina",
  thicket: "houští",
};

const PEAK_TILES = new Set(["mountains", "mountain", "hills", "tundra"]);
const MOUNTAIN_SUBS = new Set(["steep_slope", "crag", "mountain_shelf", "cliff_edge"]);
const HILL_SUBS = new Set(["hillock", "terrace", "saddle", "gravel_rise", "rocky_patch", "ridge_woods"]);
const SUB_BIOME_COLOR: Record<string, string> = {
  fertile_flat: "var(--map-plains)", grassland: "var(--map-plains)", dry_flat: "var(--map-desert)",
  hillock: "var(--map-hills)", terrace: "var(--map-hills)", saddle: "var(--map-hills)",
  steep_slope: "var(--map-mountain)", crag: "var(--map-mountain)", mountain_shelf: "var(--map-mountain)",
  pass_floor: "var(--map-hills)", dense_forest: "var(--map-forest)", ridge_woods: "var(--map-forest)",
  thick_canopy: "var(--map-forest)", clearing: "var(--map-plains)", thicket: "var(--map-forest)",
  creek_bank: "var(--map-water)", river_bank: "var(--map-water)", shore: "var(--map-water-edge)",
  harbour_flat: "var(--map-water-edge)", open_water: "var(--map-water)",
  river_channel: "var(--map-water)", lake: "var(--map-water)", cliff_edge: "var(--map-mountain-edge)",
  boggy_dip: "var(--map-swamp)", reed_marsh: "var(--map-swamp)", raised_bank: "var(--map-swamp-edge)",
  fertile_silt: "var(--map-plains-edge)", sand_flat: "var(--map-desert)", dune: "var(--map-desert-edge)",
  oasis_edge: "var(--map-plains)", rocky_patch: "var(--map-hills-edge)", gravel_rise: "var(--map-hills-edge)",
  frozen_flat: "var(--map-tundra)", permafrost_rise: "var(--map-tundra-edge)",
  sheltered_hollow: "var(--map-plains)", shallow_dip: "var(--map-plains)", open_ground: "var(--map-plains)",
};

const LAND_USE_COLOR: Record<string, string> = {
  open: "var(--map-parcel-open)", residential: "var(--map-parcel-home)", commercial: "var(--map-parcel-market)",
  industrial: "var(--map-parcel-industry)", civic: "var(--map-city-own)", military: "var(--map-city-rival)",
  sacred: "var(--map-focus)", infrastructure: "var(--map-route)",
};

const cellKey = (a: number, b: number) => `${a},${b}`;
/** Normalises every stored path-cell shape into map coordinates. */
const parsePathCell = (cell: PathCell): { a: number; b: number } | null => {
  if (typeof cell === "string") {
    const [a, b] = cell.split(",").map(Number);
    return Number.isFinite(a) && Number.isFinite(b) ? { a, b } : null;
  }
  if (Array.isArray(cell)) {
    const [a, b] = cell.map(Number);
    return Number.isFinite(a) && Number.isFinite(b) ? { a, b } : null;
  }
  if (cell && typeof cell === "object") {
    const a = cell.x ?? cell.q;
    const b = cell.y ?? cell.r;
    if (Number.isFinite(Number(a)) && Number.isFinite(Number(b))) return { a: Number(a), b: Number(b) };
  }
  return null;
};
const corridorKeyOf = (cells: Array<{ a: number; b: number }>) => cells.map(cell => `${cell.a},${cell.b}`).join(">");
const ROAD_TRACE_CENTER = { x: Math.floor(TILE_PARCEL_COLS / 2), y: Math.floor(TILE_PARCEL_ROWS / 2) };
const roadEdgeKey = (from: { a: number; b: number }, to: { a: number; b: number }) => (
  from.a < to.a || (from.a === to.a && from.b <= to.b)
    ? `${from.a},${from.b}>${to.a},${to.b}`
    : `${to.a},${to.b}>${from.a},${from.b}`
);
const sameMacroCell = (sub: SubRoadCell, cell: { a: number; b: number }) => sub.gridX === cell.a && sub.gridY === cell.b;

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 8;
const LABEL_ZOOM = 1.15;
const clampZoom = (value: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, value));

/** Map layer visibility that survives reloads, one localStorage key per layer. */
function useMapLayer(key: string, initial = true) {
  const storageKey = `ch_mapLayer_${key}`;
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return initial;
    const stored = window.localStorage.getItem(storageKey);
    return stored === null ? initial : stored === "1";
  });
  useEffect(() => {
    if (typeof window !== "undefined") window.localStorage.setItem(storageKey, visible ? "1" : "0");
  }, [storageKey, visible]);
  return [visible, setVisible] as const;
}

/** Siege camp props sized to the soldier figures: shaded ridge tents with pennants, campfires. */
const SiegeCampProp = ({ variant, banner }: { variant: number; banner: string }) => {
  const v = variant % 4;
  const wood = "var(--map-road-edge, #5b3b1f)";
  const canvas = "var(--map-label, #e8dcc0)";
  const shade = "var(--map-road, #8a5a2b)";
  const fire = "var(--map-marker, #f59e0b)";
  // Ridge tent: two shaded faces, ridge pole with a pennant, dark open flap, guy lines.
  const tent = (x: number, y: number, s = 1, flip = false) => <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    <path d="M-3.4 1.4 L0 -3.2 L3.4 1.4 Z" fill={canvas} stroke={wood} strokeWidth=".3" strokeLinejoin="round" />
    <path d="M0 -3.2 L3.4 1.4 L.4 1.4 Z" fill={shade} opacity=".45" />
    <path d="M0 -3.2 L0 1.4 L-1.1 1.4 Z" fill={wood} opacity=".55" />
    <line x1="-3.4" y1="1.4" x2="-4.4" y2="2.2" stroke={wood} strokeWidth=".25" />
    <line x1="3.4" y1="1.4" x2="4.4" y2="2.2" stroke={wood} strokeWidth=".25" />
    <line x1="0" y1="-3.2" x2="0" y2="-5.4" stroke={wood} strokeWidth=".3" />
    <path d="M0 -5.4 Q1 -5.2 1.9 -4.9 L0 -4.4 Z" fill={banner} /></g>;
  // Campfire: stone ring, crossed logs, two-tone flame.
  const campfire = (x: number, y: number, s = 1) => <g transform={`translate(${x},${y}) scale(${s})`}>
    <ellipse cx="0" cy="1.2" rx="2" ry=".9" fill={wood} opacity=".3" />
    <circle cx="-1.4" cy=".9" r=".45" fill={shade} /><circle cx="0" cy="1.3" r=".45" fill={shade} /><circle cx="1.4" cy=".9" r=".45" fill={shade} />
    <line x1="-1.1" y1=".6" x2="1.1" y2="1" stroke={wood} strokeWidth=".45" strokeLinecap="round" />
    <line x1="-1.1" y1="1" x2="1.1" y2=".6" stroke={wood} strokeWidth=".45" strokeLinecap="round" />
    <path d="M-.9 .4 Q0 -2.6 .9 .4 Q0 1 -.9 .4 Z" fill={fire} />
    <path d="M-.4 .2 Q0 -1.4 .4 .2 Q0 .7 -.4 .2 Z" fill="var(--map-label, #fff3d6)" /></g>;
  return <g pointerEvents="visiblePainted">
    <ellipse cx="0" cy="1.8" rx="5.4" ry="2.2" fill={wood} opacity=".14" />
    {v === 0 && <>{tent(-2, 0)}{tent(2.8, 1.2, .8, true)}</>}
    {v === 1 && <>{tent(-1.4, -.6, 1.05)}{campfire(2.8, 1.6, .9)}</>}
    {v === 2 && <>{campfire(-2.6, 1.4, .85)}{tent(1.8, 0, .95, true)}</>}
    {v === 3 && <>{tent(-2.6, .4, .85)}{tent(.6, -1, 1.05)}{tent(3, 1.4, .75, true)}</>}
  </g>;
};

export default function IsometricSquareMap({ sessionId, playerName, currentTurn = 1, onCityClick, gridKind = "hex6", onDetailOpenChange, resetSignal = 0, citiesVersion = "", editorActive = false, onEditorClose, worldName }: Props) {
  const isMobile = useIsMobile();
  const viewportRef = useRef<HTMLDivElement>(null);
  const worldTransformRef = useRef<SVGGElement>(null);
  const pinchRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ distance: number; zoom: number; pan: { x: number; y: number }; center: { x: number; y: number } } | null>(null);
  const dragRef = useRef<{ x: number; y: number; panX: number; panY: number; zoom: number; moved: boolean } | null>(null);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [parcelEconomyVersion, setParcelEconomyVersion] = useState(0);
  const [cities, setCities] = useState<City[]>([]);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [armies, setArmies] = useState<Army[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [cityParcels, setCityParcels] = useState<TileParcel[]>([]);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 40 });
  const cameraRef = useRef({ zoom: 1, pan: { x: 0, y: 40 } });
  const cameraFrameRef = useRef<number | null>(null);
  const cameraCommitRef = useRef<number | null>(null);
  const [selected, setSelected] = useState<Tile | null>(null);
  const [detailSection, setDetailSection] = useState<MapDetailSection>("overview");
  const hasInitialized = useRef(false);
  const lastSelectedId = useRef<string | null>(null);
  const [cityLayerCityId, setCityLayerCityId] = useState<string | null>(null);
  const [tileParcels, setTileParcels] = useState<TileParcel[]>([]);
  // Persisted villages are visual anchors; they never create a second population pool.
  const { data: mapVillages = [] } = useQuery({
    queryKey: ["map-rural-villages-all", sessionId],
    enabled: !!sessionId,
    queryFn: async () => {
      const { data, error } = await (supabase.from as any)("rural_settlements")
        .select("id, parcel_id, name, level").eq("session_id", sessionId);
      if (error) return [] as { id: string; parcel_id: string; name: string; level: number }[];
      return (data || []) as { id: string; parcel_id: string; name: string; level: number }[];
    },
  });
  const villageByParcel = useMemo(() => new Map(mapVillages.map(v => [v.parcel_id, v])), [mapVillages]);

  const { data: mgmt } = useManagementReport(sessionId, playerName, currentTurn);
  const cellSettlements = useMemo(() => new Map(regionalSettlements((mgmt?.report as any) || {}).map(s => [s.cell, s])), [mgmt]);
  const parcelActuals = useMemo(() => indexParcelProducers((mgmt?.report as any)?.producers), [mgmt]);
  const [parcelsLoading, setParcelsLoading] = useState(false);
  const [parcelsError, setParcelsError] = useState<string | null>(null);
  const parcelRequestRef = useRef(0);
  const [claimingParcel, setClaimingParcel] = useState<number | null>(null);
  const [regionDraft, setRegionDraft] = useState("");
  const [treasury, setTreasury] = useState({ gold: 0, production: 0 });
  const [selectedArmyId, setSelectedArmyId] = useState<string | null>(null);
  const [armyPanelCollapsed, setArmyPanelCollapsed] = useState(false);
  const collapseArmyPanelForMap = useCallback(() => setArmyPanelCollapsed(true), []);
  useEffect(() => { setArmyPanelCollapsed(false); }, [selectedArmyId]);
  const [armyMoveMode, setArmyMoveMode] = useState(false);
  useEffect(() => { if (armyMoveMode) setArmyPanelCollapsed(true); }, [armyMoveMode]);
  const [armyWaypoints, setArmyWaypoints] = useState<Micro[]>([]);
  const armyMoveTarget = armyWaypoints.length ? armyWaypoints[armyWaypoints.length - 1] : null;
  const setArmyMoveTarget = useCallback((m: Micro | null) => setArmyWaypoints(prev => m ? [...prev, m] : prev.slice(0, -1)), []);
  const clearArmyWaypoints = useCallback(() => setArmyWaypoints([]), []);
  const [armyMoving, setArmyMoving] = useState(false);
  const [formationSaving, setFormationSaving] = useState(false);
  const [selectedMicroFindings, setSelectedMicroFindings] = useState<Array<{ kind?: string }> | null>(null);
  const [flowRows, setFlowRows] = useState<FlowRow[]>([]);
  const [openCorridor, setOpenCorridor] = useState<string | null>(null);
  const [hoverCorridor, setHoverCorridor] = useState<string | null>(null);

  const [showRoutes, setShowRoutes] = useMapLayer("routes");
  const [showNodes, setShowNodes] = useMapLayer("nodes");
  const [showLabels, setShowLabels] = useMapLayer("labels");
  const [showSubBiomes, setShowSubBiomes] = useMapLayer("subBiomes");
  const [showProvinces, setShowProvinces] = useMapLayer("provinces");
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAtlas, setShowAtlas] = useState(false);
  const [atlasFocus, setAtlasFocus] = useState<string | null>(null);
  const [atlasDeposits, setAtlasDeposits] = useState<Map<string, { kind: any }[] | null> | null>(null);
  useEffect(() => { let live = true; supabase.auth.getUser().then(async ({ data }) => {
    if (!data.user) return; const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).eq("role", "admin");
    if (live) setIsAdmin((roles || []).length > 0); }); return () => { live = false; }; }, []);
  useEffect(() => {
    if (!showAtlas || atlasDeposits) return;
    supabase.functions.invoke("admin-resource-atlas", { body: { sessionId } }).then(({ data, error }) => {
      if (error || !data?.tiles) { toast.error("Mapu surovin se nepodařilo načíst"); setShowAtlas(false); return; }
      setAtlasDeposits(new Map((data.tiles as any[]).map(t => [`${t.x},${t.y}`, t.deposits])));
    });
  }, [showAtlas, atlasDeposits, sessionId]);
  const [provinceRows, setProvinceRows] = useState<{ id: string; name: string; owner_player: string | null }[]>([]);
  const [territoryDistricts, setTerritoryDistricts] = useState<{ id: string; city_id: string; owner_player: string; name: string; kind: string }[]>([]);
  const [districtMembers, setDistrictMembers] = useState<Map<string, string>>(new Map());
  const [districtDraft, setDistrictDraft] = useState({ name: "", kind: "forest" });
  const [districtBusy, setDistrictBusy] = useState(false);
  const loadTerritoryNames = useCallback(async () => {
    const [pr, td, tm] = await Promise.all([
      supabase.from("provinces").select("id, name, owner_player").eq("session_id", sessionId),
      supabase.from("territory_districts").select("id, city_id, owner_player, name, kind").eq("session_id", sessionId),
      supabase.from("territory_district_parcels").select("district_id, parcel_id").eq("session_id", sessionId),
    ]);
    setProvinceRows((pr.data || []) as any); setTerritoryDistricts((td.data || []) as any);
    setDistrictMembers(new Map(((tm.data || []) as any[]).map(m => [m.parcel_id, m.district_id])));
  }, [sessionId]);
  useEffect(() => { void loadTerritoryNames(); }, [loadTerritoryNames]);
  const [selectedParcelId, setSelectedParcelId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [parcelContents, setParcelContents] = useState<ParcelContent[]>([]);
  const [selectedMacroSurvey, setSelectedMacroSurvey] = useState<MacroSurveySnapshot | null>(null);
  const [infrastructure, setInfrastructure] = useState<TileInfrastructure[]>([]);
  const [roadSegments, setRoadSegments] = useState<RoadSegment[]>([]);
  const [roadProjects, setRoadProjects] = useState<RoadProject[]>([]);
  const [roadDraft, setRoadDraft] = useState<SubRoadCell[]>([]);
  const [roadDraftLevel, setRoadDraftLevel] = useState(1);
  const [buildingTemplates, setBuildingTemplates] = useState<BuildingTemplate[]>([]);
  const [constructionEntities, setConstructionEntities] = useState<ConstructionEntity[]>([]);
  const [recentlyBuiltParcelId, setRecentlyBuiltParcelId] = useState<string | null>(null);
  const [buildingAction, setBuildingAction] = useState<string | null>(null);
  const [newCityName, setNewCityName] = useState("");
  const [districts, setDistricts] = useState<CityDistrict[]>([]);
  const [productionPick, setProductionPick] = useState<Record<string, string>>({});
  const [storedSubBiomes, setStoredSubBiomes] = useState<StoredSubBiome[]>([]);
  /** Which built structure the player opened for inspection. */
  const [buildingTarget, setBuildingTarget] = useState<BuildingTarget | null>(null);
  const [hexPopulation, setHexPopulation] = useState<HexPopulation[]>([]);



  const tileCell = useCallback((tile: Tile) => ({
    a: tile.grid_x !== null ? tile.grid_x : tile.q,
    b: tile.grid_y !== null ? tile.grid_y : tile.r,
  }), []);
  const entityCell = useCallback((entity: { grid_x: number | null; grid_y: number | null; hex_q?: number; hex_r?: number; province_q?: number; province_r?: number }) => ({
    a: entity.grid_x !== null ? entity.grid_x : entity.hex_q ?? entity.province_q ?? 0,
    b: entity.grid_y !== null ? entity.grid_y : entity.hex_r ?? entity.province_r ?? 0,
  }), []);

  const load = useCallback(async () => {
    const [tileRes, cityRes, nodeRes, routeRes, tradeFlowRes, basketFlowRes, armyRes, parcelRes, subBiomeRes, realmRes, contentRes, infrastructureRes, roadSegmentRes, roadProjectRes, templateRes, buildingRes, districtRes, hexPopulationRes, sessionRes] = await Promise.all([
      supabase.from("province_hexes").select("id, q, r, grid_x, grid_y, province_id, biome_family, owner_player, mean_height, is_passable, has_river, river_direction, coastal").eq("session_id", sessionId).limit(4000),
      supabase.from("cities").select("id, name, province_q, province_r, grid_x, grid_y, owner_player, settlement_level, population_total, housing_capacity, development_level, birth_rate, death_rate, migration_pressure, founded_parcel_index").eq("session_id", sessionId),
      supabase.from("province_nodes").select("id, name, hex_q, hex_r, grid_x, grid_y, node_type, node_tier, node_subtype, city_id, controlled_by, production_output, wealth_output, food_value, parcel_index, upgrade_level, infrastructure_level").eq("session_id", sessionId).eq("is_active", true),
      supabase.from("flow_paths").select("route_id, path_cells, hex_path").eq("session_id", sessionId),
      supabase.from("trade_flows").select("id, good_key, path_cells, transport_modes, source_city_id, target_city_id, source_player, target_player, volume_per_turn, effective_price").eq("session_id", sessionId).not("path_cells", "is", null),
      supabase.from("basket_trade_flows").select("id, basket_key, path_cells, transport_modes, source_city_id, target_city_id, source_player, target_player, volume, gross_value").eq("session_id", sessionId).eq("turn_number", currentTurn).not("path_cells", "is", null),
      supabase.from("military_stacks").select("id, name, hex_q, hex_r, grid_x, grid_y, player_name, controller_player, soldiers, morale, unit_count, power, stance, formation_type, battle_formation, assignment, moved_this_turn, parcel_index").eq("session_id", sessionId).eq("is_active", true).eq("is_deployed", true),
      supabase.from("tile_parcels").select("id, grid_x, grid_y, parcel_index, parcel_x, parcel_y, sub_biome, elevation, buildable, build_cost_multiplier, capacity_slots, status, land_use, city_id, owner_player, claim_kind").eq("session_id", sessionId).not("city_id", "is", null).limit(6000),
      loadStaticTerrain(sessionId).then(t => t.subBiomes),
      supabase.from("realm_resources").select("gold_reserve, production_reserve").eq("session_id", sessionId).eq("player_name", playerName).maybeSingle(),
      supabase.from("tile_parcel_contents").select("id, parcel_id, entity_type, entity_id, slots_used").eq("session_id", sessionId),
      supabase.from("tile_infrastructure").select("id, grid_x, grid_y, owner_player, level, target_level, status, progress").eq("session_id", sessionId),
      supabase.from("road_segments").select("id, project_id, owner_player, from_x, from_y, to_x, to_y, level, status, progress, capacity, utilization, maintenance, bridge_count, sub_path_cells").eq("session_id", sessionId),
      supabase.from("road_projects").select("id, owner_player, level, status, progress, path_cells, sub_path_cells, bridge_count, cost_gold, cost_production").eq("session_id", sessionId),
      loadStaticTerrain(sessionId).then(t => t.templates),
      supabase.from("city_buildings").select("id, name, category, status, build_started_turn, build_duration, completed_turn, parcel_id").eq("session_id", sessionId).not("parcel_id", "is", null),
      supabase.from("city_districts").select("id, city_id, name, status, district_type, basket_key, basket_output, is_staffed, population_capacity, build_started_turn, build_turns, completed_turn, parcel_id").eq("session_id", sessionId),
      supabase.from("hex_population").select("q, r, carrying_capacity, rural_population, mobile_population, last_resolved_turn").eq("session_id", sessionId).limit(4000),
      supabase.from("game_sessions").select("parcel_economy_version").eq("id", sessionId).single(),
    ]);
    setParcelEconomyVersion(Number(sessionRes.data?.parcel_economy_version || 0));
    setTiles((tileRes.data || []) as Tile[]); setCities((cityRes.data || []) as City[]); setNodes((nodeRes.data || []) as Node[]);
    // One animated line per physical corridor, but every movement along it stays
    // readable, so a click can list what actually travels there.
    const corridors = new Map<string, Route>();
    const rows: FlowRow[] = [];
    const collect = (raw: any[], layer: "goods" | "baskets") => {
      raw.forEach(flow => {
        const cells = (Array.isArray(flow.path_cells) ? flow.path_cells : []).map(parsePathCell).filter(Boolean) as Array<{ a: number; b: number }>;
        if (cells.length < 2) return;
        const corridor = corridorKeyOf(cells);
        if (!corridors.has(corridor)) corridors.set(corridor, { route_id: corridor, path_cells: flow.path_cells, hex_path: null, transport_modes: flow.transport_modes });
        const volume = Number(layer === "baskets" ? flow.volume : flow.volume_per_turn) || 0;
        rows.push({
          id: `${layer}:${flow.id}`, corridor, layer,
          label: String(layer === "baskets" ? flow.basket_key : flow.good_key || "—"),
          sourceCityId: flow.source_city_id ?? null, targetCityId: flow.target_city_id ?? null,
          sourcePlayer: flow.source_player ?? null, targetPlayer: flow.target_player ?? null,
          volume,
          value: Number(layer === "baskets" ? flow.gross_value : volume * (Number(flow.effective_price) || 0)) || 0,
          modes: Array.isArray(flow.transport_modes) ? flow.transport_modes.map(String) : [],
        });
      });
    };
    collect((basketFlowRes.data || []) as any[], "baskets");
    collect((tradeFlowRes.data || []) as any[], "goods");
    setFlowRows(rows);
    const economicRoutes = [...corridors.values()];
    setRoutes((economicRoutes.length ? economicRoutes : (routeRes.data || [])) as unknown as Route[]); setArmies((armyRes.data || []) as Army[]);
    setCityParcels((parcelRes.data || []) as TileParcel[]);
    setStoredSubBiomes((subBiomeRes.data || []) as StoredSubBiome[]);
    setParcelContents((contentRes.data || []) as ParcelContent[]);
    setInfrastructure((infrastructureRes.data || []) as TileInfrastructure[]);
    setRoadSegments((roadSegmentRes.data || []) as RoadSegment[]);
    setRoadProjects((roadProjectRes.data || []) as unknown as RoadProject[]);
    setBuildingTemplates((templateRes.data || []) as unknown as BuildingTemplate[]);
    setDistricts((districtRes.data || []) as unknown as CityDistrict[]);
    setConstructionEntities([
      ...((buildingRes.data || []) as ConstructionEntity[]),
      ...((districtRes.data || []).filter((item: any) => item.parcel_id).map((item: any) => ({ ...item, build_duration: item.build_turns, category: item.district_type === "residential" ? "residential" : "economic" })) as ConstructionEntity[]),
    ]);
    setHexPopulation((hexPopulationRes.data || []) as HexPopulation[]);

    setTreasury({ gold: Number(realmRes.data?.gold_reserve || 0), production: Number(realmRes.data?.production_reserve || 0) });
  }, [sessionId, playerName, currentTurn, citiesVersion]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (resetSignal === 0) return;
    setSelected(null);
    setSelectedArmyId(null);
    setSelectedParcelId(null);
    setSelectedNodeId(null);
    setCityLayerCityId(null);
    setRoadDraft([]);
    setBuildingAction(null);
  }, [resetSignal]);
  const editorGameSelection = useRef<{ tile: Tile | null; army: string | null; parcel: string | null; node: string | null; city: string | null } | null>(null);
  useEffect(() => {
    if (editorActive) {
      // Preserve the selected game object, but suspend its panel/orders while editor clicks own the map.
      editorGameSelection.current = { tile: selected, army: selectedArmyId, parcel: selectedParcelId, node: selectedNodeId, city: cityLayerCityId };
      setSelected(null); setSelectedArmyId(null); setSelectedParcelId(null); setSelectedNodeId(null);
      setCityLayerCityId(null); setRoadDraft([]); setBuildingAction(null); setArmyMoveMode(false);
      onDetailOpenChange?.(false);
    } else if (editorGameSelection.current) {
      const saved = editorGameSelection.current; editorGameSelection.current = null;
      setSelected(saved.tile); setSelectedArmyId(saved.army); setSelectedParcelId(saved.parcel); setSelectedNodeId(saved.node); setCityLayerCityId(saved.city);
      onDetailOpenChange?.(!!saved.tile || !!saved.army);
    }
  }, [editorActive]); // eslint-disable-line react-hooks/exhaustive-deps
  // Viewing/reloading the map is read-only. Founding and explicit rollout commands
  // own city footprints; auto-seeding here caused writes and a second full reload.

  /**
   * Pointer gestures move one SVG group directly, at most once per animation frame.
   * React receives the settled camera afterwards instead of reconciling the whole world
   * for every pointer event. All children keep stable world coordinates and hitboxes.
   */
  const syncCameraTransform = useCallback(() => {
    const camera = cameraRef.current;
    worldTransformRef.current?.setAttribute("transform", mapCameraTransform(camera));
  }, []);
  useLayoutEffect(() => { syncCameraTransform(); });
  const paintCamera = useCallback(() => {
    cameraFrameRef.current = null;
    syncCameraTransform();
  }, [syncCameraTransform]);
  const updateCamera = useCallback((next: { zoom: number; pan: { x: number; y: number } }, settle: "now" | "debounce" | "gesture") => {
    cameraRef.current = { zoom: clampZoom(next.zoom), pan: next.pan };
    if (cameraFrameRef.current === null) cameraFrameRef.current = window.requestAnimationFrame(paintCamera);
    if (cameraCommitRef.current !== null) { window.clearTimeout(cameraCommitRef.current); cameraCommitRef.current = null; }
    if (settle === "gesture") return;
    const commit = () => {
      cameraCommitRef.current = null;
      setZoom(cameraRef.current.zoom);
      setPan(cameraRef.current.pan);
    };
    if (settle === "now") commit();
    else cameraCommitRef.current = window.setTimeout(commit, 90);
  }, [paintCamera]);
  useEffect(() => () => {
    if (cameraFrameRef.current !== null) window.cancelAnimationFrame(cameraFrameRef.current);
    if (cameraCommitRef.current !== null) window.clearTimeout(cameraCommitRef.current);
  }, []);

  const center = useMemo(() => {
    if (!tiles.length) return { x: 0, y: 0 };
    const points = tiles.map(tile => projectCell("square4", tileCell(tile), TILE_SIZE));
    return { x: points.reduce((sum, point) => sum + point.x, 0) / points.length, y: points.reduce((sum, point) => sum + point.y, 0) / points.length };
  }, [tiles, tileCell]);
  const home = useCallback(() => {
    const element = viewportRef.current; if (!element) return;
    updateCamera({ zoom: 1, pan: { x: element.clientWidth / 2 - center.x, y: element.clientHeight * 0.35 - center.y } }, "now");
    setSelected(null); setCityLayerCityId(null); onDetailOpenChange?.(false);
  }, [center, onDetailOpenChange, updateCamera]);
  useEffect(() => {
    if (tiles.length > 0 && !hasInitialized.current) {
      home();
      hasInitialized.current = true;
    }
  }, [tiles.length, home]);

  const cityById = useMemo(() => new Map(cities.map(city => [city.id, city])), [cities]);
  const cityCellOf = useCallback((city: City) => entityCell(city), [entityCell]);
  /** Which city holds land on a given map cell. */
  const cityByCell = useMemo(() => {
    const map = new Map<string, string>();
    cities.forEach(city => { const cell = cityCellOf(city); map.set(cellKey(cell.a, cell.b), city.id); });
    cityParcels.forEach(parcel => {
      if (parcel.city_id) map.set(cellKey(parcel.grid_x, parcel.grid_y), map.get(cellKey(parcel.grid_x, parcel.grid_y)) || parcel.city_id);
    });
    return map;
  }, [cities, cityParcels, cityCellOf]);
  const parcelsByCell = useMemo(() => {
    const map = new Map<string, TileParcel[]>();
    cityParcels.forEach(parcel => {
      const key = cellKey(parcel.grid_x, parcel.grid_y);
      map.set(key, [...(map.get(key) || []), parcel]);
    });
    return map;
  }, [cityParcels]);
  const cityCellsById = useMemo(() => {
    const map = new Map<string, string[]>();
    cityParcels.forEach(parcel => {
      if (!parcel.city_id) return;
      const list = map.get(parcel.city_id) || [];
      const key = cellKey(parcel.grid_x, parcel.grid_y);
      if (!list.includes(key)) map.set(parcel.city_id, [...list, key]);
    });
    return map;
  }, [cityParcels]);

  /** Macro rivers use the exact same 6×6 channel footprint as the opened parcel layer. */
  const riverSegments = useMemo(() => {
    const tileByCell = new Map(tiles.map(tile => { const cell = tileCell(tile); return [cellKey(cell.a, cell.b), tile] as const; }));
    const points = new Map<string, { x: number; y: number }>();
    tiles.filter(tile => tile.has_river).forEach(tile => {
      const cell = tileCell(tile);
      const neighbours = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }].flatMap(step => {
        const neighbour = tileByCell.get(cellKey(cell.a + step.dx, cell.b + step.dy));
        return neighbour ? [{ dx: step.dx, dy: step.dy, terrain: {
          biome_family: neighbour.biome_family, elevation: neighbour.mean_height,
          has_river: neighbour.has_river, river_direction: neighbour.river_direction,
          is_passable: neighbour.is_passable,
        } }] : [];
      });
      riverChannelCells(sessionId, cell.a, cell.b, {
        biome_family: tile.biome_family, elevation: tile.mean_height, has_river: tile.has_river,
        river_direction: tile.river_direction, is_passable: tile.is_passable,
      }, neighbours).forEach(parcel => {
        const key = cellKey(cell.a * TILE_PARCEL_COLS + parcel.x, cell.b * TILE_PARCEL_ROWS + parcel.y);
        const center = projectCell("square4", {
          a: cell.a + (parcel.x + .5) / TILE_PARCEL_COLS - .5,
          b: cell.b + (parcel.y + .5) / TILE_PARCEL_ROWS - .5,
        }, TILE_SIZE);
        points.set(key, center);
      });
    });
    const segments: Array<{ id: string; from: { x: number; y: number }; to: { x: number; y: number } }> = [];
    points.forEach((point, key) => {
      const [x, y] = key.split(",").map(Number);
      [{ x: x + 1, y }, { x, y: y + 1 }].forEach(next => {
        const nextKey = cellKey(next.x, next.y); const end = points.get(nextKey);
        if (end) segments.push({ id: `${key}>${nextKey}`, from: point, to: end });
      });
    });
    return segments;
  }, [tiles, tileCell, sessionId]);

  const provinceLayer = useMemo(() => {
    const byCell = new Map<string, Tile>(); tiles.forEach(t => { const c = tileCell(t); byCell.set(cellKey(c.a, c.b), t); });
    const names = new Map(provinceRows.map(p => [p.id, p.name]));
    const edges: { a: number; b: number; side: number; realm: boolean; own: boolean }[] = [];
    const sums = new Map<string, { a: number; b: number; n: number }>();
    tiles.forEach(t => {
      if (!t.province_id) return; const c = tileCell(t);
      const sm = sums.get(t.province_id) || { a: 0, b: 0, n: 0 }; sm.a += c.a; sm.b += c.b; sm.n++; sums.set(t.province_id, sm);
      [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([da, db], side) => {
        const n = byCell.get(cellKey(c.a + da, c.b + db));
        if (n?.province_id === t.province_id) return;
        if (n?.province_id && side >= 2) return; // shared edge drawn once, from the + side
        edges.push({ a: c.a, b: c.b, side, realm: (n?.owner_player || null) !== (t.owner_player || null), own: t.owner_player === playerName });
      });
    });
    const labels = [...sums.entries()].filter(([id]) => names.has(id)).map(([id, m]) => ({ id, name: names.get(id)!, a: m.a / m.n, b: m.b / m.n }));
    return { edges, labels };
  }, [tiles, tileCell, provinceRows, playerName]);
  const tileByCell = useMemo(() => new Map(tiles.map(tile => {
    const cell = tileCell(tile); return [cellKey(cell.a, cell.b), tile] as const;
  })), [tiles, tileCell]);
  const infrastructureByCell = useMemo(
    () => new Map(infrastructure.map(item => [cellKey(item.grid_x, item.grid_y), item])),
    [infrastructure],
  );
  /** Screen point of one sub-parcel, in unpanned map space. */
  const subPoint = useCallback((a: number, b: number, px: number, py: number) => projectCell("square4", {
    a: a + (px + .5) / TILE_PARCEL_COLS - .5,
    b: b + (py + .5) / TILE_PARCEL_ROWS - .5,
  }, TILE_SIZE), []);
  const terrainOf = useCallback((tile: Tile) => ({
    biome_family: tile.biome_family, elevation: tile.mean_height, has_river: tile.has_river,
    river_direction: tile.river_direction, is_coastal: tile.coastal, is_passable: tile.is_passable,
  }), []);
  /**
   * Deterministic sub-biome survey of a cell, cached per cell so the macro map can tint the
   * hinted sub-parcel grid with the very same terrain the opened parcel layer shows.
   */
  const subBiomeCache = useRef(new Map<string, TileParcelSpec[]>());
  useEffect(() => { subBiomeCache.current.clear(); }, [tiles, sessionId]);
  /** Already materialized sub-parcels are the truth; the hint must never diverge from them. */
  const storedSubBiomesByCell = useMemo(() => {
    const map = new Map<string, TileParcelSpec[]>();
    storedSubBiomes.forEach(row => {
      const key = cellKey(row.grid_x, row.grid_y);
      const spec = {
        parcelIndex: row.parcel_index, parcelX: row.parcel_x, parcelY: row.parcel_y, subBiome: row.sub_biome,
      } as TileParcelSpec;
      map.set(key, [...(map.get(key) || []), spec]);
    });
    return map;
  }, [storedSubBiomes]);
  const subBiomesOf = useCallback((tile: Tile, a: number, b: number) => {
    const key = cellKey(a, b);
    const stored = storedSubBiomesByCell.get(key) || [];
    return completeParcelTerrain(stored, () => {
      const cached = subBiomeCache.current.get(key);
      if (cached) return cached;
      const neighbours = CARDINAL_STEPS.flatMap(step => {
        const neighbour = tileByCell.get(cellKey(a + step.dx, b + step.dy));
        return neighbour ? [{ dx: step.dx, dy: step.dy, terrain: terrainOf(neighbour) }] : [];
      });
      const specs = generateTileParcels(sessionId, a, b, terrainOf(tile), neighbours);
      subBiomeCache.current.set(key, specs);
      return specs;
    });
  }, [storedSubBiomesByCell, tileByCell, terrainOf, sessionId]);


  /** Exact sub-parcel trace for every road edge; trade animation reuses this instead of drawing a parallel route. */
  const roadTraceByEdge = useMemo(() => {
    const traces = new Map<string, SubRoadCell[]>();
    roadSegments.filter(segment => segment.status !== "blocked").forEach(segment => {
      const from = { a: segment.from_x, b: segment.from_y };
      const to = { a: segment.to_x, b: segment.to_y };
      const start: SubRoadCell = { gridX: from.a, gridY: from.b, parcelX: ROAD_TRACE_CENTER.x, parcelY: ROAD_TRACE_CENTER.y };
      const end: SubRoadCell = { gridX: to.a, gridY: to.b, parcelX: ROAD_TRACE_CENTER.x, parcelY: ROAD_TRACE_CENTER.y };
      const trace = Array.isArray(segment.sub_path_cells) && segment.sub_path_cells.length >= 2
        ? segment.sub_path_cells
        : [start, ...subRoadPathBetween(start, end)];
      traces.set(roadEdgeKey(from, to), trace);
    });
    return traces;
  }, [roadSegments]);

  /** Roads live on the sub-parcel grid; legacy segments receive a deterministic fallback trace. */
  const buildRoadSurface = useCallback((draft: SubRoadCell[], draftLevel: number) => {
    const surface = new Map<string, { level: number; steps: RoadStep[]; cells: Map<string, { x: number; y: number }>; draft: boolean }>();
    const push = (x: number, y: number, level: number, step: RoadStep | null, isDraft: boolean, sub?: { x: number; y: number }) => {
      const key = cellKey(x, y);
      const entry = surface.get(key) || { level: 0, steps: [] as RoadStep[], cells: new Map<string, { x: number; y: number }>(), draft: false };
      entry.level = Math.max(entry.level, level);
      entry.draft = entry.draft || isDraft;
      if (step && !entry.steps.some(item => item.dx === step.dx && item.dy === step.dy)) entry.steps.push(step);
      if (sub) entry.cells.set(`${sub.x},${sub.y}`, sub);
      surface.set(key, entry);
    };
    const projectsWithExactTrace = new Set<string>();
    roadProjects.filter(project => project.status !== "cancelled" && project.sub_path_cells?.length).forEach(project => {
      projectsWithExactTrace.add(project.id);
      project.sub_path_cells.forEach(sub => push(sub.gridX, sub.gridY, project.level, null, project.status === "building", { x: sub.parcelX, y: sub.parcelY }));
    });
    roadSegments.filter(segment => segment.status !== "blocked" && (!segment.project_id || !projectsWithExactTrace.has(segment.project_id))).forEach(segment => {
      if (segment.sub_path_cells?.length) {
        // Stored traces may hold only the border crossing points: densify gaps and join each
        // crossing to its macro cell centre, so connected segments render as one continuous road.
        const cells = segment.sub_path_cells as SubRoadCell[];
        const dense: SubRoadCell[] = [cells[0]];
        for (let i = 1; i < cells.length; i++) dense.push(...(areSubRoadNeighbours(cells[i - 1], cells[i]) ? [cells[i]] : subRoadPathBetween(cells[i - 1], cells[i])));
        const ends = [cells[0], cells[cells.length - 1]];
        ends.forEach(end => {
          const centre: SubRoadCell = { gridX: end.gridX, gridY: end.gridY, parcelX: ROAD_TRACE_CENTER.x, parcelY: ROAD_TRACE_CENTER.y };
          if (end.parcelX !== centre.parcelX || end.parcelY !== centre.parcelY) dense.push(...subRoadPathBetween(end, centre));
        });
        dense.forEach(sub => push(sub.gridX, sub.gridY, segment.level, null, segment.status === "building", { x: sub.parcelX, y: sub.parcelY }));
      } else {
        // Legacy segments carry no sub-parcel trace: draw the same thin line a player would build.
        const mid = { x: Math.floor(TILE_PARCEL_COLS / 2), y: Math.floor(TILE_PARCEL_ROWS / 2) };
        const from: SubRoadCell = { gridX: segment.from_x, gridY: segment.from_y, parcelX: mid.x, parcelY: mid.y };
        const to: SubRoadCell = { gridX: segment.to_x, gridY: segment.to_y, parcelX: mid.x, parcelY: mid.y };
        [from, ...subRoadPathBetween(from, to)].forEach(sub =>
          push(sub.gridX, sub.gridY, segment.level, null, segment.status === "building", { x: sub.parcelX, y: sub.parcelY }));
      }
    });
    draft.forEach(sub => push(sub.gridX, sub.gridY, draftLevel, null, true, { x: sub.parcelX, y: sub.parcelY }));
    return new Map([...surface.entries()].map(([key, entry]) => {
      const [x, y] = key.split(",").map(Number);
      const cells = entry.cells.size ? [...entry.cells.values()] : tileRoadCells(sessionId, x, y, entry.steps);
      return [key, { level: entry.level, draft: entry.draft, cells }];
    }));
  }, [roadSegments, roadProjects, sessionId]);
  // The draft is a lightweight SVG overlay. It must not rebake the static world on every cell.
  const terrainRoadSurfaceByCell = useMemo(() => buildRoadSurface([], 1), [buildRoadSurface]);
  const roadSurfaceByCell = useMemo(
    () => roadDraft.length ? buildRoadSurface(roadDraft, roadDraftLevel) : terrainRoadSurfaceByCell,
    [roadDraft, roadDraftLevel, buildRoadSurface, terrainRoadSurfaceByCell],
  );

  /** Thin connected centre-lines replace the old whole-parcel road fill. */
  const roadVisualNetwork = useMemo(() => {
    const byGlobal = new Map<string, { gridX: number; gridY: number; parcelX: number; parcelY: number; level: number; draft: boolean }>();
    roadSurfaceByCell.forEach((entry, key) => {
      const [gridX, gridY] = key.split(",").map(Number);
      entry.cells.forEach(sub => {
        const globalX = gridX * TILE_PARCEL_COLS + sub.x;
        const globalY = gridY * TILE_PARCEL_ROWS + sub.y;
        const globalKey = `${globalX},${globalY}`;
        const existing = byGlobal.get(globalKey);
        if (!existing || entry.level > existing.level) byGlobal.set(globalKey, { gridX, gridY, parcelX: sub.x, parcelY: sub.y, level: entry.level, draft: entry.draft });
        else if (entry.draft) existing.draft = true;
      });
    });
    const segments: Array<{ id: string; from: { x: number; y: number }; to: { x: number; y: number }; level: number; draft: boolean; river: boolean }> = [];
    const isRiver = (cell: { gridX: number; gridY: number; parcelX: number; parcelY: number }) => {
      const tile = tileByCell.get(cellKey(cell.gridX, cell.gridY));
      return !!tile && subBiomesOf(tile, cell.gridX, cell.gridY).some(spec => spec.parcelX === cell.parcelX && spec.parcelY === cell.parcelY && spec.subBiome === "river_channel");
    };
    byGlobal.forEach((cell, globalKey) => {
      const [globalX, globalY] = globalKey.split(",").map(Number);
      [[1, 0], [0, 1]].forEach(([dx, dy]) => {
        const neighbour = byGlobal.get(`${globalX + dx},${globalY + dy}`);
        if (!neighbour) return;
        const from = subPoint(cell.gridX, cell.gridY, cell.parcelX, cell.parcelY);
        const to = subPoint(neighbour.gridX, neighbour.gridY, neighbour.parcelX, neighbour.parcelY);
        const level = Math.max(cell.level, neighbour.level);
        const river = isRiver(cell) || isRiver(neighbour);
        segments.push({ id: `${globalKey}>${globalX + dx},${globalY + dy}`, from, to, level, draft: cell.draft || neighbour.draft, river });
      });
    });
    const bridges = segments.filter(segment => segment.river).map(segment => ({
      id: `bridge-${segment.id}`,
      point: { x: (segment.from.x + segment.to.x) / 2, y: (segment.from.y + segment.to.y) / 2 },
      angle: Math.atan2(segment.to.y - segment.from.y, segment.to.x - segment.from.x) * 180 / Math.PI,
      level: segment.level,
      draft: segment.draft,
    }));
    return { segments, bridges };
  }, [roadSurfaceByCell, tileByCell, subBiomesOf, subPoint]);

  const roadDraftSummary = useMemo(() => {
    const macroPath = macroPathFromSubRoad(roadDraft);
    if (roadDraft.length < 2) return { bridges: 0, gold: 0, production: 0, turns: 0, macroLength: Math.max(0, macroPath.length - 1), subLength: 0 };
    const tier = tileInfrastructureLevel(roadDraftLevel);
    if (!tier) return { bridges: 0, gold: 0, production: 0, turns: 0, macroLength: 0, subLength: 0 };
    const draftTiles = roadDraft.map(cell => tileByCell.get(cellKey(cell.gridX, cell.gridY))).filter((tile): tile is Tile => !!tile);
    const terrainFactor = draftTiles.length ? draftTiles.reduce((sum, tile) => sum + (["mountain", "mountains"].includes(tile.biome_family) ? 1.8 : tile.biome_family === "swamp" ? 1.5 : tile.biome_family === "hills" ? 1.25 : 1), 0) / draftTiles.length : 1;
    const bridges = new Set(roadDraft.filter(sub => {
      const tile = tileByCell.get(cellKey(sub.gridX, sub.gridY));
      return tile ? subBiomesOf(tile, sub.gridX, sub.gridY).some(spec => spec.parcelX === sub.parcelX && spec.parcelY === sub.parcelY && spec.subBiome === "river_channel") : false;
    }).map(sub => `${sub.gridX * TILE_PARCEL_COLS + sub.parcelX},${sub.gridY * TILE_PARCEL_ROWS + sub.parcelY}`)).size;
    const subLength = Math.max(0, new Set(roadDraft.map(sub => `${sub.gridX * TILE_PARCEL_COLS + sub.parcelX},${sub.gridY * TILE_PARCEL_ROWS + sub.parcelY}`)).size - 1);
    const macroLength = macroPath.length - 1;
    const edgeEquivalent = subLength / TILE_PARCEL_COLS;
    return { bridges, gold: Math.ceil(tier.gold * edgeEquivalent * terrainFactor + bridges * 45), production: Math.ceil(tier.production * edgeEquivalent * terrainFactor + bridges * 30), turns: tier.turns, macroLength, subLength };
  }, [roadDraft, roadDraftLevel, tileByCell, subBiomesOf]);

  const roadDraftBlock = useMemo(() => {
    if (roadDraft.length < 2) return "Nakresli alespoň dva sousední podčtverce.";
    if (treasury.gold < roadDraftSummary.gold || treasury.production < roadDraftSummary.production) return `Chybí zdroje: potřeba ${roadDraftSummary.gold} zlata a ${roadDraftSummary.production} produkce.`;
    // Same rule as the server: one physical road per macro edge; paved roads need no trail first.
    const byEdge = new Map<string, { level: number; status: string }>();
    roadSegments.forEach(segment => {
      const key = roadEdgeKey({ a: segment.from_x, b: segment.from_y }, { a: segment.to_x, b: segment.to_y });
      const previous = byEdge.get(key);
      if (!previous || Number(segment.level) > previous.level) byEdge.set(key, { level: Number(segment.level), status: segment.status });
    });
    const macroPath = macroPathFromSubRoad(roadDraft);
    for (let i = 1; i < macroPath.length; i += 1) {
      const from = { a: macroPath[i - 1].x, b: macroPath[i - 1].y };
      const to = { a: macroPath[i].x, b: macroPath[i].y };
      const existing = byEdge.get(roadEdgeKey(from, to));
      const where = `mezi poli ${from.a},${from.b} a ${to.a},${to.b}`;
      if (existing && existing.level >= roadDraftLevel) return `Tady už cesta ${where} je (úroveň ${existing.level}) — existující úsek znovu nestavíš.`;
    }
    return null;
  }, [roadDraft, roadDraftLevel, roadDraftSummary, treasury, roadSegments]);


  /**
   * While drawing: how far from each of my settlements and nodes a finished road still
   * hooks them into the transport system. Shown so the player knows how far to build.
   */
  const roadCatchmentOverlay = useMemo(() => {
    if (roadDraft.length === 0) return [];
    const reach = new Map<string, { a: number; b: number; edge: boolean }>();
    const paint = (origin: { a: number; b: number }, radius: number) => {
      for (let da = -radius; da <= radius; da++) {
        for (let db = -radius; db <= radius; db++) {
          const distance = Math.max(Math.abs(da), Math.abs(db));
          if (distance > radius) continue;
          const key = cellKey(origin.a + da, origin.b + db);
          const existing = reach.get(key);
          const edge = distance === radius;
          if (!existing) reach.set(key, { a: origin.a + da, b: origin.b + db, edge });
          else if (!edge) existing.edge = false;
        }
      }
    };
    cities.filter(city => city.owner_player === playerName)
      .forEach(city => paint(cityCellOf(city), cityCatchmentRadius(city)));
    nodes.filter(node => node.controlled_by === playerName)
      .forEach(node => paint(entityCell(node), nodeCatchmentRadius(node)));
    return [...reach.values()];
  }, [roadDraft.length, cities, nodes, playerName, cityCellOf, entityCell]);

  /**
   * A route is only drawn where a road was actually built: every macro step must own a stored
   * road trace. Routes without a finished road are internal topology only — never invented on the map.
   */
  const routePolylines = useMemo(() => routes.flatMap(route => {
    const path = gridKind === "square4" && Array.isArray(route.path_cells) ? route.path_cells : route.hex_path;
    if (!Array.isArray(path) || path.length < 2) return [];
    const cells = path.map(parsePathCell).filter(Boolean) as Array<{ a: number; b: number }>;
    if (cells.length < 2) return [];
    const points: Array<{ x: number; y: number }> = [];
    const pushSubPoint = (sub: SubRoadCell) => {
      const point = subPoint(sub.gridX, sub.gridY, sub.parcelX, sub.parcelY);
      const last = points[points.length - 1];
      if (!last || Math.abs(last.x - point.x) > 0.01 || Math.abs(last.y - point.y) > 0.01) points.push(point);
    };
    for (let index = 0; index < cells.length - 1; index += 1) {
      const from = cells[index];
      const to = cells[index + 1];
      const storedTrace = roadTraceByEdge.get(roadEdgeKey(from, to));
      if (!storedTrace?.length) return [];
      const first = storedTrace[0];
      const last = storedTrace[storedTrace.length - 1];
      const oriented = sameMacroCell(first, from) || !sameMacroCell(last, from)
        ? storedTrace
        : [...storedTrace].reverse();
      oriented.forEach(pushSubPoint);
    }
    if (points.length < 2) return [];
    return [{ id: route.route_id || JSON.stringify(path), points }];
  }), [routes, gridKind, subPoint, roadTraceByEdge]);


  /** One war-band illustration per cell; further stacks are folded into a count badge. */
  const armyGroups = useMemo(() => {
    const groups = new Map<string, { cell: { a: number; b: number }; list: Army[] }>();
    armies.forEach(army => {
      const cell = entityCell(army);
      const key = cellKey(cell.a, cell.b);
      const group = groups.get(key) || { cell, list: [] };
      group.list.push(army);
      groups.set(key, group);
    });
    return [...groups.entries()].map(([key, group]) => ({
      key,
      cell: group.cell,
      list: [...group.list].sort((left, right) => right.soldiers - left.soldiers),
    }));
  }, [armies, entityCell]);
  const selectedArmy = useMemo(() => armies.find(army => army.id === selectedArmyId) || null, [armies, selectedArmyId]);
  const [siegeView, setSiegeView] = useState<SiegeMapView | null>(null);
  const [battlePicking, setBattlePicking] = useState(false);
  const [battlePicked, setBattlePicked] = useState<{ x: number; y: number }[]>([]);
  const [fieldBattle, setFieldBattle] = useState<FieldBattleView | null>(null);
  const [fieldBattleClick, setFieldBattleClick] = useState<FieldBattleClick | null>(null);
  const battlefieldCells = fieldBattle?.cells ?? null;
  // Armies in an active field battle rest in camps on the strategic map; the tactical view is only for participants with the battle open.
  const [battleCampStacks, setBattleCampStacks] = useState<Set<string>>(new Set());
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase.from("field_battles").select("attacker_stack_id, defender_stack_id").eq("session_id", sessionId).neq("status", "finished");
      if (cancelled) return;
      const ids = (data || []).flatMap(b => [b.attacker_stack_id, b.defender_stack_id]).sort();
      setBattleCampStacks(prev => ids.length === prev.size && ids.every(id => prev.has(id)) ? prev : new Set(ids));
    };
    void load(); const t = setInterval(() => { if (document.visibilityState === "visible") void load(); }, 15000);
    return () => { cancelled = true; clearInterval(t); };
  }, [sessionId, fieldBattle?.status]);
  const fieldBattleStacks = useMemo(() => new Set((fieldBattle?.units ?? []).filter(u => u.x !== null).map(u => u.stackId)), [fieldBattle]);
  const onBattlePicking = useCallback((on: boolean, initial: { x: number; y: number }[]) => { setBattlePicking(on); setBattlePicked(initial); }, []);
  const [siegeUnitKey, setSiegeUnitKey] = useState<string | null>(null);
  useEffect(() => { if (siegeUnitKey) setArmyPanelCollapsed(true); }, [siegeUnitKey]);
  const [siegeMapOrder, setSiegeMapOrder] = useState<{ unitKey: string; target: any; n: number } | null>(null);
  useEffect(() => { setSiegeUnitKey(null); }, [selectedArmyId]);
  // All active sieges + this turn's orders: squads stand in front of their wall (with a ram) or inside a breached city.
  const [siegeScene, setSiegeScene] = useState<{ sieges: { id: string; city_id: string; walls: { id: number; breached: boolean }[]; attacker_player: string; defender_player: string; last_report: any }[]; orders: { unit_key: string; target: any }[] }>({ sieges: [], orders: [] });
  useEffect(() => {
    let off = false;
    void (async () => {
      const { data: sg } = await supabase.from("sieges").select("id, city_id, walls, attacker_player, defender_player, last_report").eq("session_id", sessionId).eq("status", "active");
      const ids = (sg || []).map((x: any) => x.id);
      const { data: o } = ids.length ? await supabase.from("siege_orders").select("unit_key, target").in("siege_id", ids).eq("turn_number", currentTurn) : { data: [] as any[] };
      if (!off) setSiegeScene({ sieges: (sg || []) as any, orders: (o || []) as any });
    })();
    return () => { off = true; };
  }, [sessionId, currentTurn, siegeView]);
  const cityParcelPoint = (p: { x: number; y: number }, index: number) => {
    const px = (index % 6 + .5) / 6, py = (Math.floor(index / 6) + .5) / 6;
    return { x: p.x + (px - py) * TILE_SIZE, y: p.y + (px + py - 1) * TILE_SIZE / 2 };
  };
  const siegeSpotRef = useRef<(lead: any, unitKey: string, order: number) => { x: number; y: number; ram: boolean; camp?: boolean } | null>(() => null);
  const siegeSpot = (lead: any, unitKey: string, order: number) => siegeSpotRef.current(lead, unitKey, order);
  useEffect(() => { setArmyMoveMode(false); clearArmyWaypoints(); }, [selectedArmyId, clearArmyWaypoints]);
  const [movementSubBiomes, setMovementSubBiomes] = useState<StoredSubBiome[] | null>(null);
  useEffect(() => {
    setMovementSubBiomes(null);
    if (!armyMoveMode || !selectedArmy) return;
    let cancelled = false;
    const cell = entityCell(selectedArmy);
    const x = selectedArmy.grid_x ?? cell.a, y = selectedArmy.grid_y ?? cell.b;
    // The world-wide map read can be truncated. Read all nearby micro terrain in stable pages.
    void (async () => {
      try {
        const rows: StoredSubBiome[] = [];
        for (let offset = 0; ; offset += 1000) {
          const { data, error } = await supabase.from("tile_parcels")
            .select("grid_x, grid_y, parcel_index, parcel_x, parcel_y, sub_biome")
            .eq("session_id", sessionId).gte("grid_x", x - 5).lte("grid_x", x + 5)
            .gte("grid_y", y - 5).lte("grid_y", y + 5)
            .order("grid_x").order("grid_y").order("parcel_index").range(offset, offset + 999);
          if (error) throw error;
          rows.push(...(data || []));
          if ((data?.length ?? 0) < 1000) break;
        }
        if (!cancelled) setMovementSubBiomes(rows);
      } catch {
        if (!cancelled) { toast.error("Terén pro přesun se nepodařilo načíst. Zkus přesun znovu."); setArmyMoveMode(false); }
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [armyMoveMode, selectedArmy?.id, selectedArmy?.grid_x, selectedArmy?.grid_y, sessionId]);
  /** Same terrain the server validates with: stored sub-squares, macro biome otherwise, completed road cells. */
  const microTerrainAt = useMemo(() => {
    const macro = new Map<string, Tile>();
    tiles.forEach(tile => { if (tile.grid_x !== null && tile.grid_y !== null) macro.set(cellKey(tile.grid_x, tile.grid_y), tile); });
    const sub = new Map<string, string>();
    (movementSubBiomes ?? storedSubBiomes).forEach(row => sub.set(microKey(microOf(row.grid_x, row.grid_y, row.parcel_index)), row.sub_biome));
    const road = new Set<string>();
    roadSegments.forEach(segment => {
      if (segment.status !== "completed" || !Array.isArray(segment.sub_path_cells)) return;
      segment.sub_path_cells.forEach((c: any) => road.add(`${c.gridX * MICRO_PER_TILE + c.parcelX},${c.gridY * MICRO_PER_TILE + c.parcelY}`));
    });
    return (m: Micro): MicroTerrain | undefined => {
      const t = tileOfMicro(m); const tile = macro.get(cellKey(t.gridX, t.gridY));
      if (!tile) return undefined;
      return { macroBiome: tile.biome_family, macroPassable: tile.is_passable, subBiome: sub.get(microKey(m)) ?? null, road: road.has(microKey(m)) };
    };
  }, [tiles, storedSubBiomes, movementSubBiomes, roadSegments]);
  const selectedArmyMicro = useMemo(() => {
    if (!selectedArmy) return null;
    const cell = entityCell(selectedArmy);
    return microOf(selectedArmy.grid_x ?? cell.a, selectedArmy.grid_y ?? cell.b, selectedArmy.parcel_index ?? fallbackArmyParcel(selectedArmy.id));
  }, [selectedArmy, entityCell]);
  const armyPlanTarget = armyMoveTarget;
  const armyMovePlan = useMemo(() => (armyMoveMode && movementSubBiomes !== null && selectedArmyMicro && armyPlanTarget)
    ? planMicroRoute(selectedArmyMicro, armyWaypoints, microTerrainAt) : null, [armyMoveMode, movementSubBiomes, selectedArmyMicro, armyPlanTarget, armyWaypoints, microTerrainAt]);
  const setBattleFormation = async (formation: string) => {
    if (!selectedArmy || formationSaving) return;
    setFormationSaving(true);
    const result = await dispatchCommand({ sessionId, turnNumber: currentTurn, actor: { name: playerName }, commandType: "SET_BATTLE_FORMATION",
      commandPayload: { stackId: selectedArmy.id, formation } });
    setFormationSaving(false);
    if (!result.ok) { toast.error(result.error || "Změna formace selhala"); return; }
    toast.success("Formace změněna"); await load();
  };
  const confirmArmyMove = async () => {
    if (!selectedArmy || !armyMovePlan || armyMovePlan.path.length < 2) return;
    setArmyMoving(true);
    const result = await dispatchCommand({ sessionId, turnNumber: currentTurn, actor: { name: playerName }, commandType: "MOVE_STACK",
      commandPayload: { stackId: selectedArmy.id, stackName: selectedArmy.name, microPath: armyMovePlan.path } });
    setArmyMoving(false);
    if (!result.ok) { toast.error(result.error || "Přesun se nepodařil"); return; }
    toast.success(`${selectedArmy.name} vyrazila o ${armyMovePlan.path.length - 1} políček`);
    setArmyMoveMode(false); clearArmyWaypoints(); await load();
  };
  const selectedArmyStack = useMemo(() => {
    if (!selectedArmy) return [];
    const cell = entityCell(selectedArmy);
    return armyGroups.find(group => group.key === cellKey(cell.a, cell.b))?.list || [];
  }, [selectedArmy, armyGroups, entityCell]);

  const sortedTiles = useMemo(() => [...tiles].sort((left, right) => {
    const a = tileCell(left); const b = tileCell(right); return (a.a + a.b) - (b.a + b.b);
  }), [tiles, tileCell]);

  /** Static terrain baked into bitmap chunks (world coords, no pan) — no ~100k SVG terrain nodes. */
  const [terrainRaster, setTerrainRaster] = useState<TerrainRaster | null>(null);
  const terrainRasterRef = useRef<TerrainRaster | null>(null);
  useEffect(() => () => {
    terrainRasterRef.current?.forEach(chunk => URL.revokeObjectURL(chunk.url));
  }, []);
  useEffect(() => {
    if (!sortedTiles.length) return;
    let cancelled = false;
    const controller = new AbortController();
    const handle = window.setTimeout(() => {
      const quads: TerrainQuad[] = []; const sprites: TerrainSprite[] = [];
      sortedTiles.forEach(tile => {
        const cell = tileCell(tile); const point = projectCell("square4", cell, TILE_SIZE);
        const P = (a: number, b: number): [number, number] => [point.x + (a - b) * TILE_SIZE, point.y + (a + b - 1) * TILE_SIZE / 2];
        const hasFootprint = (parcelsByCell.get(cellKey(cell.a, cell.b)) || []).length > 0;
        const roadSubs = new Set((terrainRoadSurfaceByCell.get(cellKey(cell.a, cell.b))?.cells || []).map(sub => `${sub.x}:${sub.y}`));
        const peakTile = PEAK_TILES.has(tile.biome_family);
        subBiomesOf(tile, cell.a, cell.b).forEach(parcel => {
          const x0 = parcel.parcelX / TILE_PARCEL_COLS, x1 = (parcel.parcelX + 1) / TILE_PARCEL_COLS;
          const y0 = parcel.parcelY / TILE_PARCEL_ROWS, y1 = (parcel.parcelY + 1) / TILE_PARCEL_ROWS;
          const subTex = subBiomeTex(parcel.subBiome);
          const texture = subTex || TERRAIN_TEX[tile.biome_family];
          const variation = mapVisualVariation(sessionId, cell.a, cell.b, parcel.parcelX, parcel.parcelY);
          const tint = polishedTerrainTint(parcel.subBiome);
          quads.push({
            pts: [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)],
            tex: texture,
            texFilter: texture === texWater
              ? "saturate(.46) contrast(.76) brightness(.76)"
              : texture === texGrass
                ? "saturate(.72) contrast(.78) brightness(.94)"
                : texture === texRock
                  ? "saturate(.78) contrast(.9) brightness(.97)"
                  : texture === texSand ? "saturate(.8) contrast(.84)" : undefined,
            baseColor: tint,
            tint,
            tintAlpha: polishedTerrainTintAlpha(parcel.subBiome, variation.tintDelta),
            relief: !hasFootprint && subTex !== texWater && subTex !== texSand
              && (HILL_SUBS.has(parcel.subBiome) || tile.biome_family === "hills")
              ? (HILL_SUBS.has(parcel.subBiome) ? .9 : .48) * variation.scale : undefined,
          });
          if (hasFootprint || roadSubs.has(`${parcel.parcelX}:${parcel.parcelY}`)) return;
          const [cx, cy] = P((parcel.parcelX + .5) / TILE_PARCEL_COLS, (parcel.parcelY + .5) / TILE_PARCEL_ROWS);
          const forest = (SUB_BIOME_COLOR[parcel.subBiome] || "").includes("--map-forest)");
          if (forest) {
            if (variation.density < .12 && parcel.subBiome !== "thick_canopy") return;
            const w = 16 * variation.scale;
            sprites.push({
              href: sprTrees, x: cx - w / 2 + variation.offsetX, y: cy - w * .55 + variation.offsetY, w, h: w * .68,
              shadow: { dx: .6, dy: -.3, rx: w * .3, ry: w * .08, color: "var(--map-marker-edge)", opacity: .24 },
            });
            return;
          }
          if (MOUNTAIN_SUBS.has(parcel.subBiome) && peakTile && subTex !== texSand) {
            const w = (parcel.subBiome === "crag" ? 26 : 20) * variation.scale;
            sprites.push({
              href: sprMountain, x: cx - w / 2 + variation.offsetX * .5, y: cy - w * .7 + variation.offsetY * .5, w, h: w * .85,
              shadow: { dx: .7, dy: -.4, rx: w * .3, ry: w * .075, color: "var(--map-marker-edge)", opacity: .22 },
            });
            return;
          }
        });
      });
      rasterizeTerrain(quads, sprites, TILE_SIZE * .6, 3, 1024, controller.signal).then(result => {
        if (cancelled) { result.forEach(chunk => URL.revokeObjectURL(chunk.url)); return; }
        setTerrainRaster(previous => {
          if (Array.isArray(previous)) previous.forEach(chunk => URL.revokeObjectURL(chunk.url));
          terrainRasterRef.current = result;
          return result;
        });
      }).catch(error => { if (!cancelled) console.warn("Raster terénu se nepodařilo vytvořit", error); });
    }, 50);
    return () => { cancelled = true; controller.abort(); window.clearTimeout(handle); };
  }, [sortedTiles, tileCell, subBiomesOf, parcelsByCell, terrainRoadSurfaceByCell]);
  const selectedCell = selected ? tileCell(selected) : null;
  const selectedHexPopulation = selected ? hexPopulation.find(row => row.q === selected.q && row.r === selected.r) : undefined;
  const selectedParcel = tileParcels.find(parcel => parcel.id === selectedParcelId) || null;
  const selMx = selectedParcel ? selectedParcel.grid_x * 6 + (selectedParcel.parcel_index % 6) : null;
  const selMy = selectedParcel ? selectedParcel.grid_y * 6 + Math.floor(selectedParcel.parcel_index / 6) : null;
  useEffect(() => {
    setSelectedMicroFindings(null);
    if (selMx === null || selMy === null) return;
    let live = true;
    void Promise.all([
      supabase.from("micro_surveys").select("findings").eq("session_id", sessionId).eq("player_name", playerName).eq("micro_x", selMx).eq("micro_y", selMy).maybeSingle(),
      supabase.from("crop_plantings").select("kind").eq("session_id", sessionId).eq("owner_player", playerName).eq("micro_x", selMx).eq("micro_y", selMy),
    ]).then(([{ data }, { data: planted }]) => {
      if (!live) return;
      const found = [...(Array.isArray(data?.findings) ? data!.findings as Array<{ kind?: string }> : []), ...((planted || []) as Array<{ kind?: string }>)];
      setSelectedMicroFindings(found.length ? found : null);
    });
    return () => { live = false; };
  }, [sessionId, playerName, selMx, selMy]);
  useEffect(() => { setRegionDraft(selectedParcel?.region_name ?? ""); }, [selectedParcel?.id, selectedParcel?.region_name]);
  const selectedParcelContents = selectedParcel ? parcelContents.filter(item => item.parcel_id === selectedParcel.id) : [];
  const selectedNode = nodes.find(node => node.id === selectedNodeId) || null;
  const selectedParcelNodes = selectedParcel && selectedCell ? nodes.filter(node => {
    const cell = entityCell(node);
    return node.node_tier === "micro" && cell.a === selectedCell.a && cell.b === selectedCell.b && node.parcel_index === selectedParcel.parcel_index;
  }) : [];
  const selectedParcelUsed = selectedParcelContents.reduce((sum, item) => sum + item.slots_used, 0);
  const selectedInfrastructure = selectedCell ? infrastructure.find(item => item.grid_x === selectedCell.a && item.grid_y === selectedCell.b) : undefined;

  const constructionByParcel = useMemo(() => new Map(constructionEntities.map(entity => [entity.parcel_id, entity])), [constructionEntities]);
  const constructionById = useMemo(() => new Map(constructionEntities.map(entity => [entity.id, entity])), [constructionEntities]);
  /** Opening a built sub-parcel inspects its structure instead of only selecting the land. */
  const openStructureOnParcel = useCallback((parcelId: string) => {
    const content = parcelContents.find(item => item.parcel_id === parcelId && (item.entity_type === "building" || item.entity_type === "district"));
    if (content) setBuildingTarget({ type: content.entity_type as "building" | "district", id: content.entity_id });
  }, [parcelContents]);
  const revealParcelDetail = useCallback(() => {
    setDetailSection("parcels");
    window.setTimeout(() => document.getElementById("map-selected-parcel")?.scrollIntoView?.({ block: "start" }), 0);
  }, []);
  const cityLayerCity = cityLayerCityId ? cityById.get(cityLayerCityId) : undefined;
  const selectedCityId = selectedCell ? cityByCell.get(cellKey(selectedCell.a, selectedCell.b)) : undefined;
  const selectedCity = cityLayerCity || (selectedCityId ? cityById.get(selectedCityId) : undefined);
  // Worked and urban parcels on neighbouring cells retain their owning city: they are not cityless.
  const parcelBuildCity = selectedParcel?.city_id ? cityById.get(selectedParcel.city_id) : selectedCity;
  /** A neighbouring city of yours that may buy parcels on this cell. */
  const foreignOwner = selected?.owner_player && selected.owner_player !== playerName ? selected.owner_player : null;
  /** Any passable surveyed parcel can start a road; ownership limits only construction commands elsewhere. */
  const canBuildRoadHere = !!selected && selected.is_passable !== false && selected.biome_family !== "sea";
  const expansionCity = useMemo(() => {
    if (!selectedCell || selectedCity || foreignOwner) return undefined;
    return cities.find(city => {
      if (city.owner_player !== playerName) return false;
      const cells = [...(cityCellsById.get(city.id) || []), cellKey(cityCellOf(city).a, cityCellOf(city).b)];
      return cells.some(key => {
        const [x, y] = key.split(",").map(Number);
        return Math.abs(x - selectedCell.a) + Math.abs(y - selectedCell.b) === 1;
      });
    });
  }, [selectedCell, selectedCity, foreignOwner, cities, playerName, cityCellsById, cityCellOf]);


  const cityForPressure = selectedCity || expansionCity;
  const cityHeldParcels = useMemo(() => cityForPressure ? cityParcels.filter(parcel => parcel.city_id === cityForPressure.id) : [], [cityParcels, cityForPressure]);
  // Worked hinterland produces goods; it does NOT expand urban housing slots.
  const cityCapacity = cityHeldParcels.filter(parcel => parcel.claim_kind !== "worked")
    .reduce((sum, parcel) => sum + (parcel.capacity_slots || 0), 0) * POPULATION_PER_SLOT;
  const growthPressure = cityForPressure ? Math.min(100, Math.round(cityForPressure.population_total / Math.max(1, cityCapacity) * 100)) : 0;
  const occupiedParcels = cityHeldParcels.filter(parcel => parcel.status === "occupied" && parcel.claim_kind !== "worked").length;
  const netGrowth = cityForPressure ? Math.round(cityForPressure.population_total * ((cityForPressure.birth_rate || 0) - (cityForPressure.death_rate || 0)) + (cityForPressure.migration_pressure || 0)) : 0;

  const loadTileParcels = useCallback(async (gridX: number, gridY: number) => {
    const request = ++parcelRequestRef.current;
    setParcelsLoading(true);
    setParcelsError(null);
    setTileParcels([]);
    try {
      // Viewing a cell is a member-scoped read, never a parcel/city seed command.
      const { data, error } = await supabase.from("tile_parcels")
        .select("*").eq("session_id", sessionId).eq("grid_x", gridX).eq("grid_y", gridY)
        .order("parcel_index");
      if (request !== parcelRequestRef.current) return;
      if (error) throw error;
      const stored = (data ?? []) as TileParcel[];
      if (stored.length) { setTileParcels(stored); return; }
      // Not yet materialised: show the same deterministic 6×6 layout the server will create on
      // the first claim (CLAIM_TILE_PARCEL → ensureTileParcels). Unsaved preview rows have id "",
      // so id-based actions stay disabled; claiming sends only the parcel index. Read-only.
      const tile = tileByCell.get(cellKey(gridX, gridY));
      const neighbours = tile ? CARDINAL_STEPS.flatMap(step => {
        const n = tileByCell.get(cellKey(gridX + step.dx, gridY + step.dy));
        return n ? [{ dx: step.dx, dy: step.dy, terrain: terrainOf(n) }] : [];
      }) : [];
      setTileParcels(tile ? generateTileParcels(sessionId, gridX, gridY, terrainOf(tile), neighbours).map(spec => ({
        id: "", grid_x: gridX, grid_y: gridY, parcel_index: spec.parcelIndex, parcel_x: spec.parcelX, parcel_y: spec.parcelY,
        sub_biome: spec.subBiome, elevation: spec.elevation, buildable: spec.buildable, build_cost_multiplier: spec.buildCostMultiplier,
        capacity_slots: spec.capacitySlots, status: "wild", land_use: null, city_id: null, owner_player: null, claim_kind: null,
      })) : []);
    } catch {
      if (request !== parcelRequestRef.current) return;
      setParcelsError("Parcely se nepodařilo načíst. Zkontrolujte připojení a přihlášení a zkuste to znovu.");
    } finally {
      if (request === parcelRequestRef.current) setParcelsLoading(false);
    }
  }, [sessionId, tileByCell, terrainOf]);

  useEffect(() => {
    if (!selected) {
      ++parcelRequestRef.current;
      setParcelsLoading(false);
      setParcelsError(null);
      setTileParcels([]);
      setSelectedParcelId(null);
      setSelectedNodeId(null);
      lastSelectedId.current = null;
      return;
    }
    if (selected.id !== lastSelectedId.current) {
      setSelectedParcelId(null);
      lastSelectedId.current = selected.id;
      const cell = tileCell(selected);
      void loadTileParcels(cell.a, cell.b);
    }
    if (selectedNodeId) {
      const node = nodes.find(item => item.id === selectedNodeId);
      const cell = node ? entityCell(node) : null;
      const selectedTileCell = tileCell(selected);
      if (!cell || cell.a !== selectedTileCell.a || cell.b !== selectedTileCell.b) setSelectedNodeId(null);
    }
  }, [selected, selectedNodeId, nodes, entityCell, tileCell, loadTileParcels]);

  useEffect(() => {
    if (!selectedNodeId || !tileParcels.length) return;
    const node = nodes.find(item => item.id === selectedNodeId);
    const parcel = node?.parcel_index === null || node?.parcel_index === undefined
      ? undefined : tileParcels.find(item => item.parcel_index === node.parcel_index);
    if (parcel) setSelectedParcelId(parcel.id);
  }, [selectedNodeId, tileParcels, nodes]);

  const claimedSlots = useMemo(() => tileParcels.reduce((sum, parcel) =>
    parcel.status === "claimed" || parcel.status === "occupied" ? sum + (parcel.capacity_slots || 0) : sum, 0), [tileParcels]);
  // Only your own city can buy parcels — a rival settlement must never offer the action.
  const claimHost = [selectedCity, expansionCity].find(city => city?.owner_player === playerName);
  // The server prices a claim by ALL parcels the city holds (claimed/occupied, on every cell),
  // not just the ones on the inspected cell — count the same way so the shown price matches.
  const [claimedForCity, setClaimedForCity] = useState(0);
  const [workedForCity, setWorkedForCity] = useState(0);
  const claimHostId = claimHost?.id;
  const loadClaimedForCity = useCallback(async () => {
    if (!claimHostId) { setClaimedForCity(0); setWorkedForCity(0); return; }
    const { data, error } = await supabase.from("tile_parcels").select("claim_kind")
      .eq("session_id", sessionId).eq("city_id", claimHostId).in("status", ["claimed", "occupied"]);
    if (error) { console.warn("Nelze načíst nároky města", error); return; }
    const rights = (data || []) as unknown as { claim_kind?: string | null }[];
    setWorkedForCity(rights.filter(row => row.claim_kind === "worked").length);
    setClaimedForCity(rights.filter(row => row.claim_kind !== "worked").length);
  }, [sessionId, claimHostId]);
  useEffect(() => { void loadClaimedForCity(); }, [loadClaimedForCity, tileParcels]);

  const claimParcel = async (parcel: TileParcel) => {
    if (!claimHost || !selectedCell || claimingParcel !== null || (parcel.status !== "wild" && parcel.claim_kind !== "worked")) return;
    // Pre-flight affordability check so the server never has to reject the click.
    const price = parcelClaimCost(Number(parcel.build_cost_multiplier || 1), claimedForCity);
    if (treasury.gold < price.gold || treasury.production < price.production) {
      toast.error(`Na parcelu chybí prostředky — potřeba ${price.gold} zlata a ${price.production} produkce (máš ${treasury.gold} / ${treasury.production}).`);
      return;
    }
    setClaimingParcel(parcel.parcel_index);
    const result = await dispatchCommand({
      sessionId, turnNumber: currentTurn, actor: { name: playerName },
      commandType: "CLAIM_TILE_PARCEL",
      commandPayload: { cityId: claimHost.id, gridX: selectedCell.a, gridY: selectedCell.b, parcelIndex: parcel.parcel_index },
    });
    setClaimingParcel(null);
    if (!result.ok) { toast.error(result.error || "Parcelu nelze získat"); return; }
    toast.success(`${claimHost.name} získalo stavební parcelu ${parcel.parcel_index + 1}`);
    await loadTileParcels(selectedCell.a, selectedCell.b);
    await loadClaimedForCity();
    await load();
  };

  const workParcel = async (parcel: TileParcel) => {
    if (!claimHost || claimingParcel !== null || parcel.status !== "wild" || claimedForCity <= workedForCity) return;
    setClaimingParcel(parcel.parcel_index);
    const result = await dispatchCommand({
      sessionId, turnNumber: currentTurn, actor: { name: playerName },
      commandType: "CLAIM_WORKED_PARCEL",
      commandPayload: { cityId: claimHost.id, parcelId: parcel.id },
    });
    setClaimingParcel(null);
    if (!result.ok) { toast.error(result.error || "Využívanou parcelu nelze připojit"); return; }
    toast.success(`Využívaná parcela připojena k městu ${claimHost.name}`);
    await loadTileParcels(parcel.grid_x, parcel.grid_y);
    await loadClaimedForCity();
    await load();
  };

  const renameParcel = async (parcel: TileParcel) => {
    if (!parcel.city_id || parcel.owner_player !== playerName || claimingParcel !== null) return;
    setClaimingParcel(parcel.parcel_index);
    const result = await dispatchCommand({
      sessionId, turnNumber: currentTurn, actor: { name: playerName },
      commandType: "RENAME_PARCEL",
      commandPayload: { parcelId: parcel.id, name: regionDraft },
    });
    setClaimingParcel(null);
    if (!result.ok) { toast.error(result.error || "Přejmenování se nezdařilo"); return; }
    toast.success(`Parcela nyní nese název ${regionDraft.trim()}`);
    await loadTileParcels(parcel.grid_x, parcel.grid_y);
    await load();
  };

  const parcelQuad = (centerPoint: { x: number; y: number }, px: number, py: number, span = 1) => {
    const point = (a: number, b: number) => `${centerPoint.x + (a - b) * TILE_SIZE},${centerPoint.y + (a + b - 1) * TILE_SIZE / 2}`;
    const a0 = px / TILE_PARCEL_COLS; const a1 = (px + span) / TILE_PARCEL_COLS;
    const b0 = py / TILE_PARCEL_ROWS; const b1 = (py + span) / TILE_PARCEL_ROWS;
    return [point(a0, b0), point(a1, b0), point(a1, b1), point(a0, b1)].join(" ");
  };

  /** SVG has no depth buffer: paint rear parcels first, then let nearer buildings occlude them. */
  const parcelsBackToFront = (parcels: TileParcel[]) => [...parcels].sort((left, right) => {
    const leftDepth = left.parcel_x + left.parcel_y;
    const rightDepth = right.parcel_x + right.parcel_y;
    return leftDepth - rightDepth || left.parcel_x - right.parcel_x || left.parcel_index - right.parcel_index;
  });

  /** Full 32-parcel survey of the cell the player is inspecting. */
  const renderTileParcels = (centerPoint: { x: number; y: number }) => {
    const cityOwned = tileParcels.filter(parcel => parcel.city_id);
    const wallEdges = footprintWallEdges(walledUrbanParcels(cityOwned), centerPoint);
    const holder = cityOwned[0]?.city_id ? cityById.get(cityOwned[0].city_id) : undefined;
    const holderColor = holder ? (holder.owner_player === playerName ? "var(--map-city-own)" : "var(--map-city-rival)") : "var(--map-city-own)";
    const hatchFill = holder && holder.owner_player !== playerName ? "url(#iso-city-hatch-rival)" : "url(#iso-city-hatch)";
    const occupiedIndexes = tileParcels.filter(parcel => parcelContents.some(item => item.parcel_id === parcel.id)).map(parcel => parcel.parcel_index);
    const roadTier = selectedInfrastructure?.level || 0;
    return <g>
      {tileParcels.map(parcel => {
        const base = SUB_BIOME_COLOR[parcel.sub_biome] || "var(--map-plains)";
        const mine = !!parcel.city_id;
        const fill = parcel.status === "occupied" ? (LAND_USE_COLOR[parcel.land_use || "civic"] || LAND_USE_COLOR.open)
          : parcel.status === "claimed" ? (parcel.claim_kind === "worked" ? "var(--map-forest)" : "var(--map-parcel-open)") : base;
        const quad = parcelQuad(centerPoint, parcel.parcel_x, parcel.parcel_y);
        const activeParcel = parcel.id === selectedParcelId;
        return <g key={parcel.id} role="button" tabIndex={0} className="cursor-pointer"
          onClick={event => { event.stopPropagation(); if (event.detail < 2 || dragRef.current?.moved) return; setSelectedParcelId(parcel.id); revealParcelDetail(); openStructureOnParcel(parcel.id); }}
          onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedParcelId(parcel.id); revealParcelDetail(); openStructureOnParcel(parcel.id); } }}>
          <polygon points={quad} fill={fill}
            stroke={activeParcel ? "var(--map-focus)" : mine ? holderColor : parcel.buildable ? "var(--map-marker-edge)" : "var(--map-mountain-edge)"}
            strokeWidth={activeParcel ? 2.2 : mine ? 1.25 : .3}
            fillOpacity={mine ? (parcel.status === "occupied" ? .9 : .7) : parcel.buildable ? (parcel.status === "wild" ? .2 : .48) : .26}
            strokeOpacity={activeParcel ? 1 : mine ? .95 : .22} />
          {/* Strong, persistent hatching distinguishes city-used land from the idle survey grid. */}
          {mine && <polygon points={quad} fill={parcel.claim_kind === "worked" ? hatchFill : "url(#iso-city-paving)"} opacity={parcel.claim_kind === "worked" ? ".32" : ".95"} pointerEvents="none" />}
          <title>{`${parcel.region_name ? parcel.region_name + " · " : ""}${parcel.parcel_index + 1} · ${SUB_BIOME_LABEL[parcel.sub_biome] || parcel.sub_biome} · výška ${parcel.elevation}${mine ? ` · patří ${holder?.name || "městu"}` : ""}`}</title>
          {villageByParcel.has(parcel.id) && (() => {
            const bounds = parcelCorners(centerPoint, parcel.parcel_x, parcel.parcel_y);
            const cx = (bounds.a.x + bounds.c.x) / 2;
            const cy = (bounds.a.y + bounds.c.y) / 2;
            const village = villageByParcel.get(parcel.id)!;
            return <g pointerEvents="none">
              <image href={spriteHamlet} x={cx - 10} y={cy - 17} width="20" height="20" preserveAspectRatio="xMidYMid meet" />
              <title>{village.name} · vesnice úrovně {village.level}</title>
            </g>;
          })()}
          {parcel.region_name && <text x={(parcelCorners(centerPoint, parcel.parcel_x, parcel.parcel_y).a.x + parcelCorners(centerPoint, parcel.parcel_x, parcel.parcel_y).c.x) / 2}
            y={(parcelCorners(centerPoint, parcel.parcel_x, parcel.parcel_y).a.y + parcelCorners(centerPoint, parcel.parcel_x, parcel.parcel_y).c.y) / 2}
            textAnchor="middle" fontSize="4" fontWeight="700" fill="var(--map-label)" pointerEvents="none">{parcel.region_name.length > 17 ? parcel.region_name.slice(0, 16) + "…" : parcel.region_name}</text>}
        </g>;
      })}
      {renderCityStreetLife(cityOwned.filter(p => p.claim_kind !== "worked"), centerPoint)}
      {/* Purchased urban plots are ringed; worked territorial claims stay outside. */}
      {renderWallRun(wallEdges, holderColor, 2, "survey-wall", holder?.owner_player)}

      {parcelsBackToFront(tileParcels.filter(parcel => parcel.status === "occupied" || (parcel.claim_kind === "worked" && parcelContents.some(item => item.parcel_id === parcel.id && item.entity_type === "building")))).map((parcel, index) => {
        const entity = constructionByParcel.get(parcel.id);
        const progress = entity?.status === "building"
          ? Math.max(8, Math.min(92, Math.round(((currentTurn - entity.build_started_turn) / Math.max(1, entity.build_duration)) * 100)))
          : 100;
        return renderParcelHouse(parcel, centerPoint, index, entity?.status === "building" || recentlyBuiltParcelId === parcel.id, progress);
      })}
    </g>;
  };

  const buildOnParcel = async (template: BuildingTemplate, resourceRecipe?:string) => {
    if (!selectedParcel || !parcelBuildCity || parcelBuildCity.owner_player !== playerName) return;
    if (selectedParcel.status === "wild") { toast.error("Nejprve parcelu zaber"); return; }
    const needGold = Number(template.cost_wealth || 0);
    const needProd = Number(template.cost_wood || 0) + Number(template.cost_stone || 0) + Number(template.cost_iron || 0);
    if (!isSandboxMode() && treasury.gold < needGold) { toast.error(`Nedostatek zlata (potřeba ${needGold}, máš ${Math.floor(treasury.gold)})`); return; }
    if (!isSandboxMode() && treasury.production < needProd) { toast.error(`Nedostatek produkce (potřeba ${needProd}, máš ${Math.floor(treasury.production)})`); return; }
    setBuildingAction(`building-${template.id}`);
    const result = await dispatchCommand({ sessionId, turnNumber: currentTurn, actor: { name: playerName }, commandType: "BUILD_BUILDING", commandPayload: {
      cityId: parcelBuildCity.id, cityName: parcelBuildCity.name, parcelId: selectedParcel.id,
      resourceRecipe,
      building: { template_id: template.id, name: template.name, category: template.category, description: template.description,
        cost_wealth: template.cost_wealth, cost_wood: template.cost_wood, cost_stone: template.cost_stone, cost_iron: template.cost_iron,
        build_duration: template.build_turns, effects: template.effects, max_level: template.max_level, level_data: template.level_data },
    }});
    setBuildingAction(null);
    if (!result.ok) { toast.error(result.error || "Stavba se nepodařila"); return; }
    setRecentlyBuiltParcelId(selectedParcel.id);
    window.setTimeout(() => setRecentlyBuiltParcelId(current => current === selectedParcel.id ? null : current), 2600);
    toast.success(`${template.name} se staví na parcele ${selectedParcel.parcel_index + 1}`); await loadTileParcels(selectedParcel.grid_x, selectedParcel.grid_y); await load();
  };

  /** Residential districts raise the city's housing capacity, so they get their own action. */
  /** Housing staffs workshops: this is the labour budget of the selected city. */
  const labour = useMemo(() => {
    const own = districts.filter(d => d.city_id === parcelBuildCity?.id && d.status === "completed");
    const housing = own.filter(d => d.district_type === "residential").length;
    const production = own.filter(d => d.district_type === "production");
    return { housing, slots: housing * PRODUCTION_PER_RESIDENTIAL, production, free: housing * PRODUCTION_PER_RESIDENTIAL - production.length };
  }, [districts, parcelBuildCity?.id]);

  /** Subnodes attached to the selected city — they feed the same markets as its districts. */
  const citySubnodes = useMemo(() => {
    if (!selectedCity) return { list: [] as Node[], production: 0, food: 0 };
    const list = nodes.filter(n => n.city_id === selectedCity.id && n.node_tier === "micro");
    return {
      list,
      production: Math.round(list.reduce((sum, n) => sum + Number(n.production_output || 0), 0) * 10) / 10,
      // wealth_output is deprecated legacy node wealth (Phase 4) — not shown to players.
      food: Math.round(list.reduce((sum, n) => sum + Number(n.food_value || 0), 0) * 10) / 10,
    };
  }, [nodes, selectedCity?.id]);

  const buildDistrict = async (district: DistrictBlueprint, basketKey?: string) => {

    if (!selectedParcel || !parcelBuildCity || parcelBuildCity.owner_player !== playerName) return;
    setBuildingAction(`district-${district.key}`);
    const result = await dispatchCommand({ sessionId, turnNumber: currentTurn, actor: { name: playerName }, commandType: "BUILD_DISTRICT", commandPayload: {
      cityId: parcelBuildCity.id, parcelId: selectedParcel.id, districtKey: district.key, basketKey,
    }});
    setBuildingAction(null);
    if (!result.ok) { toast.error(result.error || "Čtvrť se nepodařilo založit"); return; }
    setRecentlyBuiltParcelId(selectedParcel.id);
    window.setTimeout(() => setRecentlyBuiltParcelId(current => current === selectedParcel.id ? null : current), 2600);
    toast.success(district.district_type === "residential"
      ? `${district.name} vzniká · +${district.population_capacity} obyvatel`
      : `${district.name} vzniká · vyrábí ${basketKey}`);
    await loadTileParcels(selectedParcel.grid_x, selectedParcel.grid_y); await load();
  };

  /** Re-point a finished production district at a different basket. */
  const setDistrictProduction = async (districtId: string, basketKey: string) => {
    setBuildingAction(`switch-${districtId}`);
    const result = await dispatchCommand({ sessionId, turnNumber: currentTurn, actor: { name: playerName }, commandType: "SET_DISTRICT_PRODUCTION", commandPayload: { districtId, basketKey } });
    setBuildingAction(null);
    if (!result.ok) { toast.error(result.error || "Přenastavení se nepodařilo"); return; }
    toast.success(`Čtvrť nyní vyrábí ${basketKey}`); await load();
  };




  /** Single reason the selected parcel accepts nothing at all — shown instead of hiding the menu. */
  const parcelBlock = useMemo(() => {
    if (!selectedParcel) return null;
    if (!selectedParcel.buildable) return "Tato parcela je nezastavitelná (voda, skála nebo prudký sráz).";
    if (selectedParcel.claim_kind === "worked") return selectedParcel.owner_player !== playerName ? `Parcelu drží ${selectedParcel.owner_player}.`
      : selectedParcelUsed >= 1 ? "Na využívané parcele už stojí venkovská stavba." : null;
    if (selectedParcel.owner_player !== playerName) {
      return selectedParcel.owner_player
        ? `Parcelu drží ${selectedParcel.owner_player}.`
        : "Nejdřív vyber v detailu akci Koupit stavební parcelu; samotný klik nic nekupuje.";
    }
    if (!selectedParcel.city_id) return "Parcela není přiřazena žádnému tvému městu.";
    if (selectedParcelUsed >= selectedParcel.capacity_slots) return "Parcela je plná — všechny stavební sloty jsou obsazené.";
    return null;
  }, [selectedParcel, selectedParcelUsed, playerName]);

  /** Why this subnode cannot be placed on the selected parcel right now — null means buildable. */

  const subnodeBlockReason = (option: SubnodeOption): string | null => {
    if (!selectedParcel) return "Vyber podčtverec";
    if (selectedParcel.owner_player && selectedParcel.owner_player !== playerName) return `Parcelu drží ${selectedParcel.owner_player}`;
    if (foreignOwner) return `Pole ovládá ${foreignOwner}`;
    if (!selectedParcel.buildable) return "Nezastavitelná parcela";
    if (selectedParcel.claim_kind === "worked") return "Využívanou půdu je nutné před stavbou koupit";
    if (selectedParcelUsed >= selectedParcel.capacity_slots) return "Parcela je plná";
    if (option.key === "river_wharf" && !selected?.has_river && !selected?.coastal) return "Vyžaduje řeku nebo pobřeží";
    if (option.key === "farmstead" && ["mountains", "mountain", "desert"].includes(selected?.biome_family || "")) return "Nevhodný terén";
    if (treasury.gold < option.gold || treasury.production < option.production) return `Chybí zdroje (${option.gold} zlata, ${option.production} produkce)`;
    return null;
  };

  const buildSubnode = async (subtype: string, label: string) => {

    if (!selectedParcel) return;
    setBuildingAction(`node-${subtype}`);
    const result = await dispatchCommand({ sessionId, turnNumber: currentTurn, actor: { name: playerName }, commandType: "BUILD_SUBNODE", commandPayload: { parcelId: selectedParcel.id, subtype } });
    setBuildingAction(null);
    if (!result.ok) { toast.error(result.error || "Subuzel se nepodařilo postavit"); return; }
    setRecentlyBuiltParcelId(selectedParcel.id);
    window.setTimeout(() => setRecentlyBuiltParcelId(current => current === selectedParcel.id ? null : current), 2600);
    toast.success(`${label} byl postaven`); await loadTileParcels(selectedParcel.grid_x, selectedParcel.grid_y); await load();
  };

  /** Found a brand-new settlement straight on the map cell the player is inspecting. */
  const foundCityHere = async () => {
    if (!selected || !selectedCell) return;
    if (!newCityName.trim()) { toast.error("Zadej název osady"); return; }
    setBuildingAction("found-city");
    const result = await dispatchCommand({
      sessionId, turnNumber: currentTurn, actor: { name: playerName, type: "player" },
      commandType: "FOUND_CITY",
      commandPayload: {
        cityName: newCityName.trim(), provinceId: selected.province_id || null, provinceName: "",
        provinceQ: selectedCell.a, provinceR: selectedCell.b,
        ...(selectedParcel ? { parcelIndex: selectedParcel.parcel_index } : {}),
      },
    });
    setBuildingAction(null);
    if (!result.ok) { toast.error(result.error || "Osadu nelze založit"); return; }
    toast.success(`Osada ${newCityName.trim()} byla založena`);
    setNewCityName("");
    await loadTileParcels(selectedCell.a, selectedCell.b); await load();
  };



  /** Corner points of a single parcel, in draw order A(top) B(right) C(bottom) D(left). */
  const parcelCorners = (centerPoint: { x: number; y: number }, px: number, py: number) => {
    const point = (a: number, b: number) => ({ x: centerPoint.x + (a - b) * TILE_SIZE, y: centerPoint.y + (a + b - 1) * TILE_SIZE / 2 });
    const a0 = px / TILE_PARCEL_COLS; const a1 = (px + 1) / TILE_PARCEL_COLS;
    const b0 = py / TILE_PARCEL_ROWS; const b1 = (py + 1) / TILE_PARCEL_ROWS;
    return { a: point(a0, b0), b: point(a1, b0), c: point(a1, b1), d: point(a0, b1) };
  };

  /** Outer edges of a held parcel block — the line the ramparts follow, each edge only once. */
  const footprintWallEdges = (parcels: TileParcel[], centerPoint: { x: number; y: number }) => {
    const held = new Set(parcels.map(parcel => `${parcel.parcel_x},${parcel.parcel_y}`));
    const seen = new Set<string>();
    const edges: { from: { x: number; y: number }; to: { x: number; y: number } }[] = [];
    const push = (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const round = (point: { x: number; y: number }) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`;
      const key = [round(from), round(to)].sort().join("|");
      if (seen.has(key)) return;
      seen.add(key);
      edges.push({ from, to });
    };
    parcels.forEach(parcel => {
      const { a, b, c, d } = parcelCorners(centerPoint, parcel.parcel_x, parcel.parcel_y);
      if (!held.has(`${parcel.parcel_x},${parcel.parcel_y - 1}`)) push(a, b);
      if (!held.has(`${parcel.parcel_x + 1},${parcel.parcel_y}`)) push(b, c);
      if (!held.has(`${parcel.parcel_x},${parcel.parcel_y + 1}`)) push(c, d);
      if (!held.has(`${parcel.parcel_x - 1},${parcel.parcel_y}`)) push(d, a);
    });
    return edges;
  };

  /** Corners where the rampart turns — the only places a tower belongs. */
  const wallCorners = (edges: { from: { x: number; y: number }; to: { x: number; y: number } }[]) => {
    const byPoint = new Map<string, { point: { x: number; y: number }; dirs: Set<string> }>();
    edges.forEach(edge => {
      const dir = `${Math.sign(Math.round(edge.to.x - edge.from.x))},${Math.sign(Math.round((edge.to.y - edge.from.y) * 10))}`;
      [edge.from, edge.to].forEach(point => {
        const key = `${point.x.toFixed(1)},${point.y.toFixed(1)}`;
        const entry = byPoint.get(key) || { point, dirs: new Set<string>() };
        entry.dirs.add(dir);
        byPoint.set(key, entry);
      });
    });
    return [...byPoint.values()].filter(entry => entry.dirs.size > 1).map(entry => entry.point);
  };

  /** Stone rampart run: textured face, shaded base, crenellated crown and round roofed towers. */
  const renderWallRun = (
    edges: { from: { x: number; y: number }; to: { x: number; y: number } }[],
    wallColor: string, height = 2.4, prefix = "wall", owner?: string,
  ) => {
    const h = height * 1.3;
    return <g>
      {edges.map((edge, index) => (
        <path key={`${prefix}-shadow-${index}`} d={`M${edge.from.x} ${edge.from.y} L${edge.to.x} ${edge.to.y}`}
          stroke="var(--map-marker-edge)" strokeWidth="2.4" strokeLinecap="round" opacity=".35" transform="translate(.8,1)" />
      ))}
      {edges.map((edge, index) => {
        const d = `M${edge.from.x} ${edge.from.y} L${edge.to.x} ${edge.to.y} L${edge.to.x} ${edge.to.y - h} L${edge.from.x} ${edge.from.y - h} Z`;
        return <g key={`${prefix}-face-${index}`}>
          <path d={d} fill="var(--map-city-wall-dark)" />
          <path d={d} fill={`url(#${texId(texRock)})`} opacity=".55" />
          <line x1={edge.from.x} y1={edge.from.y - .3} x2={edge.to.x} y2={edge.to.y - .3} stroke="var(--map-marker-edge)" strokeWidth=".6" opacity=".6" />
        </g>;
      })}
      {edges.map((edge, index) => (
        <g key={`${prefix}-crown-${index}`}>
          <line x1={edge.from.x} y1={edge.from.y - h} x2={edge.to.x} y2={edge.to.y - h}
            stroke="var(--map-city-wall-light)" strokeWidth="1.1" strokeLinecap="square" />
          <line x1={edge.from.x} y1={edge.from.y - h - .9} x2={edge.to.x} y2={edge.to.y - h - .9}
            stroke="var(--map-city-wall-light)" strokeWidth="1" strokeDasharray=".9 .9" />
        </g>
      ))}
      {wallCorners(edges).map((point, index) => (
        <g key={`${prefix}-tower-${index}`} transform={`translate(${point.x},${point.y})`}>
          <ellipse cx=".6" cy=".8" rx="2.4" ry="1.1" fill="var(--map-marker-edge)" opacity=".35" />
          <rect x="-1.6" y={-h - 2.6} width="3.2" height={h + 2.6} fill="var(--map-city-wall-dark)" />
          <rect x="-1.6" y={-h - 2.6} width="3.2" height={h + 2.6} fill={`url(#${texId(texRock)})`} opacity=".5" />
          <rect x="-1.6" y={-h - 2.6} width="1.1" height={h + 2.6} fill="var(--map-city-wall-light)" opacity=".45" />
          <path d={`M-2.1 ${-h - 2.6} L0 ${-h - 5} L2.1 ${-h - 2.6} Z`} fill="var(--map-city-wall-dark)" stroke="none" />
          <path d={`M-1.4 ${-h - 2.6} L0 ${-h - 4.6} L1.4 ${-h - 2.6} Z`} fill={wallColor} opacity=".35" />
          <g data-city-tower-flag pointerEvents="none">
            <line x1="0" y1={-h - 4.7} x2="0" y2={-h - 9.3} stroke="var(--map-city-wall-light)" strokeWidth=".45" />
            <path d={`M.25 ${-h - 9.1} Q1.5 ${-h - 9.7} 3.2 ${-h - 8.8} L2.5 ${-h - 7.7} Q1.3 ${-h - 8.5} .25 ${-h - 8.1} Z`} fill={wallColor} stroke="var(--map-marker-edge)" strokeWidth=".2" />
            <title>{owner ? `Město: ${owner}` : "Městská vlajka"}</title>
          </g>
        </g>
      ))}
    </g>;
  };


  /** Small house or an active construction site, built in the same visual language as the walls. */
  const renderParcelHouse = (parcel: TileParcel, centerPoint: { x: number; y: number }, index: number, building = false, progress = 100) => {
    const { a, b, c, d } = parcelCorners(centerPoint, parcel.parcel_x, parcel.parcel_y);
    const cx = (a.x + b.x + c.x + d.x) / 4; const cy = (a.y + b.y + c.y + d.y) / 4;
    const width = (b.x - a.x) * .52 * .75; const height = width * .78;
    if (building) return <g key={`house-${parcel.id}`} transform={`translate(${cx},${cy})`} className="iso-construction-site">
      <path d={`M${-width} 2 L0 ${height * .5 + 2} L${width} 2 L0 ${-height * .5} Z`} fill="var(--map-city-wall-dark)" opacity=".36" />
      <g className="iso-construction-rise" style={{ "--construction-rise": `${Math.max(.18, progress / 100)}` } as CSSProperties}>
        <path d={`M${-width} 1 L0 ${-height * .5} L${width} 1 L0 ${height * .5 + 1} Z`} fill="var(--map-city-wall-dark)" opacity=".78" />
        <path d={`M${-width} 1 L0 ${-height * .5} L${width} 1 L0 ${-height * .1} Z`} fill="var(--map-city-wall-light)" opacity=".78" />
      </g>
      <path d={`M${-width - 1} 3 L${-width - 1} ${-height - 2} M${width + 1} 3 L${width + 1} ${-height - 2} M${-width - 2} ${-height * .45} L${width + 2} ${-height * .45} M${-width} 1 L${width} ${-height - 1} M${width} 1 L${-width} ${-height - 1}`} fill="none" stroke="var(--map-route)" strokeWidth=".65" className="iso-construction-scaffold" />
      <circle r="1.2" cy={height * .6 + 2} fill="var(--map-focus)" className="iso-construction-worker" />
      <title>Výstavba · {progress} %</title>
    </g>;
    const built = constructionByParcel.get(parcel.id);
    const sprite = built?.name ? buildSprite(built.name, built.category || undefined) : LAND_USE_SPRITE[parcel.land_use || ""];
    if (sprite) {
      const size = width * 2.4;
      return <g key={`house-${parcel.id}`} transform={`translate(${cx},${cy})`}>
        <path d={`M${-width} 1 L0 ${-height * .5} L${width} 1 L0 ${height * .5 + 1} Z`} fill="var(--map-city-wall-dark)" opacity=".3" />
        <image href={sprite} x={-size / 2} y={-size + height * .55} width={size} height={size} preserveAspectRatio="xMidYMax meet" />
        <title>{built?.name || parcel.land_use || "Zástavba"}</title>
      </g>;
    }

    return <g key={`house-${parcel.id}`} transform={`translate(${cx},${cy})`}>
      <path d={`M${-width} 1 L0 ${-height * .5} L${width} 1 L0 ${height * .5 + 1} Z`} fill="var(--map-city-wall-dark)" opacity=".85" />
      <path d={`M${-width} 1 L0 ${-height * .5} L${width} 1 L0 ${-height * .1} Z`} fill="var(--map-city-wall-light)" opacity=".95" />
      <rect className="iso-city-hearth" style={{ animationDelay: `${(index % 5) * .7}s` }} x={-1.4} y={-1.6} width="2.8" height="2.4" fill="var(--map-window)" />
    </g>;
  };

  /** Decorative alleys along parcel edges, not freight roads or economic infrastructure. */
  const renderCityStreetLife = (parcels: TileParcel[], centerPoint: { x: number; y: number }) => <g pointerEvents="none" data-city-street-life>
    {parcels.map((parcel, i) => {
      const { a, b, d } = parcelCorners(centerPoint, parcel.parcel_x, parcel.parcel_y);
      const x = a.x * .25 + b.x * .75, y = a.y * .25 + b.y * .75;
      return <g key={`lane-${parcel.id}`}>
        <path d={`M${b.x} ${b.y} L${a.x} ${a.y} L${d.x} ${d.y}`} fill="none" stroke="var(--map-city-mortar)" strokeWidth="1.5" />
        <path d={`M${b.x} ${b.y} L${a.x} ${a.y} L${d.x} ${d.y}`} fill="none" stroke="var(--map-city-lane)" strokeWidth=".8" />
        {i % 2 === 0 && <g transform={`translate(${x},${y})`}><g className="iso-city-walker" style={{ animationDelay: `${-(i % 7)}s` }}>
          <ellipse cy=".2" rx=".75" ry=".3" fill="var(--map-marker-edge)" opacity=".3" />
          <path d="M-.35 0 L0 -1.6 L.35 0" fill={i % 4 === 0 ? "var(--map-city-rival)" : "var(--map-army-cloth)"} />
          <circle cy="-1.8" r=".3" fill="var(--map-army-skin)" />
        </g></g>}
        {i % 4 === 1 && <g transform={`translate(${x - 1},${y})`}><path d="M-1 0 L1 1 L2 .5 L0 -.5 Z" fill="var(--map-army-wood)" stroke="var(--map-marker-edge)" strokeWidth=".2" /><circle cx="-.4" cy=".8" r=".35" fill="var(--map-army-metal-dark)" /><circle cx="1.2" cy="1.1" r=".35" fill="var(--map-army-metal-dark)" /></g>}
      </g>;
    })}
  </g>;

  /** City-held parcels of a cell: footprint, ramparts with towers, and houses. */
  const renderCityFootprint = (parcels: TileParcel[], centerPoint: { x: number; y: number }, own: boolean, owner?: string) => {
    const wallColor = own ? "var(--map-city-own)" : "var(--map-city-rival)";
    const edges = footprintWallEdges(walledUrbanParcels(parcels), centerPoint);
    const occupied = parcels.filter(parcel => parcel.status === "occupied");
    return <g>
      {parcels.map(parcel => (
        <polygon key={parcel.id} points={parcelQuad(centerPoint, parcel.parcel_x, parcel.parcel_y)}
          fill={parcel.claim_kind === "worked" ? "var(--map-parcel-open)" : "url(#iso-city-paving)"}
          stroke="var(--map-marker-edge)" strokeWidth=".25" strokeOpacity=".45"
          fillOpacity={parcel.claim_kind === "worked" ? .42 : .95} />
      ))}
      {renderCityStreetLife(parcels.filter(p => p.claim_kind !== "worked"), centerPoint)}
      {renderWallRun(edges, wallColor, 2.2, "wall", owner)}
      {parcelsBackToFront(occupied).map((parcel, index) => renderParcelHouse(parcel, centerPoint, index))}
    </g>;
  };

  /** Painted sprite of what the node actually is — no ramparts, no towers. */
  const renderWorkplaceGlyph = (node: Node, scale = 1) => {
    const style = NODE_STYLE[node.node_type] || NODE_STYLE.resource_node;
    const size = 10.5 * scale;
    return <g>
      <ellipse cx="0" cy="2.4" rx={size * .38} ry={size * .17} fill="var(--map-city-wall-dark)" opacity=".22" />
      <image href={nodeSprite(node)} x={-size / 2} y={-size + 2.6} width={size} height={size}
        preserveAspectRatio="xMidYMax meet" style={{ imageRendering: "auto" }} />

      <title>{`${node.name} · ${style.label}`}</title>
    </g>;
  };

  /** Node on the world map: a tinted footprint plus its painted sprite. */
  const renderNodeCompound = (node: Node, centerPoint: { x: number; y: number }) => {
    const style = NODE_STYLE[node.node_type] || NODE_STYLE.resource_node;
    const micro = node.node_tier === "micro";
    const size = node.node_tier === "major" ? 6 : node.node_tier === "minor" ? 3 : 1;
    const anchor = node.parcel_index ?? fallbackArmyParcel(node.id);
    const parcels = armyCampParcels(anchor, size).map((index, order) => ({
      id: `${node.id}-${order}`, parcel_x: index % TILE_PARCEL_COLS, parcel_y: Math.floor(index / TILE_PARCEL_COLS),
      parcel_index: index, status: "occupied", land_use: style.landUse,
    })) as unknown as TileParcel[];
    const cornerSet = parcels.map(parcel => parcelCorners(centerPoint, parcel.parcel_x, parcel.parcel_y));
    const center = cornerSet.reduce((acc, corners) => ({
      x: acc.x + (corners.a.x + corners.c.x) / (2 * cornerSet.length),
      y: acc.y + (corners.a.y + corners.c.y) / (2 * cornerSet.length),
    }), { x: 0, y: 0 });
    const spriteScale = micro ? .95 : node.node_tier === "minor" ? 1.5 : 2.2;
    return <g pointerEvents="auto">
      {parcels.map(parcel => (
        <polygon key={parcel.id} points={parcelQuad(centerPoint, parcel.parcel_x, parcel.parcel_y)}
          fill={LAND_USE_COLOR[style.landUse] || LAND_USE_COLOR.open} fillOpacity=".5"
          stroke={style.accent} strokeWidth=".3" strokeOpacity=".55" />
      ))}
      <g transform={`translate(${center.x},${center.y})`}>{renderWorkplaceGlyph(node, spriteScale)}</g>
    </g>;
  };


  const renderSelectedCellSubnodes = (centerPoint: { x: number; y: number }) => {
    if (!selectedCell) return null;
    return nodes.filter(node => {
      const cell = entityCell(node);
      return node.node_tier === "micro" && node.parcel_index !== null && cell.a === selectedCell.a && cell.b === selectedCell.b;
    }).map((node, order) => {
      const index = node.parcel_index;
      if (index === null) return null;
      const parcel = tileParcels.find(item => item.parcel_index === index);
      if (!parcel) return null;
      const corners = parcelCorners(centerPoint, parcel.parcel_x, parcel.parcel_y);
      const point = { x: (corners.a.x + corners.c.x) / 2, y: (corners.a.y + corners.c.y) / 2 };
      const active = selectedNodeId === node.id;
      const style = NODE_STYLE[node.node_type] || NODE_STYLE.resource_node;
      return <g key={node.id} role="button" tabIndex={0} aria-label={`Otevřít subuzel ${node.name}`}
        className="cursor-pointer" transform={`translate(${point.x},${point.y - order * 2})`}
        onClick={event => { event.stopPropagation(); setSelectedParcelId(parcel.id); setSelectedNodeId(node.id); }}
        onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedParcelId(parcel.id); setSelectedNodeId(node.id); } }}>
        {active && <polygon points={parcelQuad(centerPoint, parcel.parcel_x, parcel.parcel_y).split(" ").map(pair => {
          const [x, y] = pair.split(",").map(Number);
          return `${x - point.x},${y - point.y}`;
        }).join(" ")} fill="none" stroke="var(--map-focus)" strokeWidth="1.2" />}
        {renderWorkplaceGlyph(node, 1.1)}
        <title>{`${node.name} · parcela ${index + 1}`}</title>
      </g>;
    });
  };

  const at = (a: number, b: number) => projectCell("square4", { a, b }, TILE_SIZE);
  const zoomBy = (factor: number, screenX?: number, screenY?: number, settle: "now" | "debounce" = "now") => {
    const { zoom: current, pan: currentPan } = cameraRef.current;
    const next = clampZoom(current * factor);
    if (next === current) return;
    const element = viewportRef.current;
    const px = screenX ?? (element ? element.clientWidth / 2 : 0);
    const py = screenY ?? (element ? element.clientHeight / 2 : 0);
    updateCamera(zoomMapCameraAt({ zoom: current, pan: currentPan }, next, { x: px, y: py }), settle);
  };
  const zoomHandlerRef = useRef(zoomBy);
  zoomHandlerRef.current = zoomBy;
  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const dy = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1);
      const rect = element.getBoundingClientRect();
      zoomHandlerRef.current(Math.exp(-dy * 0.0018), event.clientX - rect.left, event.clientY - rect.top, "debounce");
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);
  const focusTile = (tile: Tile, requestedCityId?: string) => {
    const element = viewportRef.current; if (!element) return;
    const cell = tileCell(tile); const projected = projectCell("square4", cell, TILE_SIZE);
    const cityId = requestedCityId || cityByCell.get(cellKey(cell.a, cell.b));
    const city = cityId ? cityById.get(cityId) : undefined;
    const targetZoom = city ? 2.25 : 1.65;
    setSelected(tile);
    setDetailSection("overview");
    setCityLayerCityId(city?.id || null);
    onDetailOpenChange?.(true);
    updateCamera({ zoom: targetZoom, pan: { x: element.clientWidth * (city ? .47 : .38) / targetZoom - projected.x, y: element.clientHeight * .46 / targetZoom - projected.y } }, "now");
  };

  const startRoadDraft = () => {
    if (!selectedCell || !selectedParcel || parcelsLoading || !canBuildRoadHere) {
      toast.error(parcelsLoading ? "Počkej na načtení podčtverců" : "Nejprve vyber průchodný podčtverec");
      return;
    }
    const start: SubRoadCell = { gridX: selectedCell.a, gridY: selectedCell.b, parcelX: selectedParcel.parcel_x, parcelY: selectedParcel.parcel_y };
    setRoadDraftLevel(1);
    setRoadDraft([start]);
    setCityLayerCityId(null);
    setSelectedParcelId(null);
    setSelectedNodeId(null);
    setSelected(null);
    onDetailOpenChange?.(false);
    toast.info("Klikáním nebo tažením vyznač trasu přes sousední podčtverce. Mapu posuneš pravým nebo prostředním tlačítkem, přiblížíš kolečkem.");
  };

  const extendRoadDraft = (next: SubRoadCell) => {
    setRoadDraft(current => {
      const last = current[current.length - 1];
      if (!last) return [next];
      const sameCell = (a: SubRoadCell, b: SubRoadCell) =>
        a.gridX === b.gridX && a.gridY === b.gridY && a.parcelX === b.parcelX && a.parcelY === b.parcelY;
      const existingIndex = current.findIndex(item => sameCell(item, next));
      // Clicking the immediately previous cell is a convenient one-step undo.
      if (existingIndex >= 0 && existingIndex === current.length - 2) return current.slice(0, -1);
      if (existingIndex >= 0 && existingIndex !== current.length - 1) return current;

      const passable = (cell: SubRoadCell) => {
        const tile = tileByCell.get(cellKey(cell.gridX, cell.gridY));
        return !!tile && tile.is_passable !== false && tile.biome_family !== "sea";
      };
      if (!passable(next)) { toast.error("Tímto podčtvercem cesta vést nemůže"); return current; }

      // Clicking or dragging over a gap fills the trace in between — around water and
      // impassable ground — so the player never has to hit every sub-parcel by hand.
      let filled: SubRoadCell[] = [];
      if (areSubRoadNeighbours(last, next)) filled = [next];
      else {
        const straight = subRoadPathBetween(last, next);
        filled = straight.every(passable) ? straight : (subRoadDetour(last, next, passable) ?? []);
        if (!filled.length) { toast.error("Mezi těmito podčtverci nevede průchodná trasa"); return current; }
      }


      // Revisits are legal: a drawn loop stays a loop instead of being silently cut back.
      return [...current, ...filled];

    });
  };

  const confirmRoadDraft = async () => {
    if (roadDraftBlock) { toast.error(roadDraftBlock); return; }
    const pathCells = macroPathFromSubRoad(roadDraft);
    setBuildingAction("road-path");
    const result = await dispatchCommand({ sessionId, turnNumber: currentTurn, actor: { name: playerName }, commandType: "BUILD_ROAD_PATH", commandPayload: { pathCells, subPathCells: roadDraft, level: roadDraftLevel } });
    setBuildingAction(null);
    if (!result.ok) { toast.error(result.error || "Cestu nelze postavit"); return; }
    toast.success(`${tileInfrastructureLevel(roadDraftLevel)?.label || "Cesta"}: projekt zahájen`);
    setRoadDraft([]);
    await load();
  };
  const leaveCityLayer = () => {
    setCityLayerCityId(null);
    setSelected(null);
    onDetailOpenChange?.(false);
    const element = viewportRef.current;
    if (element) updateCamera({ zoom: 1, pan: { x: element.clientWidth / 2 - center.x, y: element.clientHeight * .35 - center.y } }, "now");
  };

  // ── Admin map editor (draft over the live map; saved only through editor-apply) ──
  const editorParcelByMicro = useMemo(() => {
    const used = new Map<string, number>();
    parcelContents.forEach(item => used.set(item.parcel_id, (used.get(item.parcel_id) || 0) + item.slots_used));
    const map = new Map<string, EditorParcel>();
    cityParcels.forEach(parcel => {
      const city = parcel.city_id ? cityById.get(parcel.city_id) : undefined;
      if (!city) return;
      map.set(microKey(microOf(parcel.grid_x, parcel.grid_y, parcel.parcel_index)), {
        cityId: city.id, cityName: city.name, owner: city.owner_player, status: parcel.status, claimKind: parcel.claim_kind ?? null,
        buildable: parcel.buildable, capacity: parcel.claim_kind === "worked" ? 1 : parcel.capacity_slots, used: used.get(parcel.id) || 0,
      });
    });
    return map;
  }, [cityParcels, parcelContents, cityById]);
  const editorBuildable = useMemo(() => !editorActive ? [] : cityParcels.filter(parcel => {
    const info = editorParcelByMicro.get(microKey(microOf(parcel.grid_x, parcel.grid_y, parcel.parcel_index)));
    return !!info && info.claimKind !== "worked" && ["claimed", "occupied"].includes(info.status) && info.buildable && info.used < info.capacity;
  }).map(parcel => microOf(parcel.grid_x, parcel.grid_y, parcel.parcel_index)), [editorActive, cityParcels, editorParcelByMicro]);
  const editorBaseSubBiome = useCallback((m: Micro) => {
    const t = tileOfMicro(m); const tile = tileByCell.get(cellKey(t.gridX, t.gridY));
    return tile ? subBiomesOf(tile, t.gridX, t.gridY).find(spec => spec.parcelIndex === t.parcelIndex)?.subBiome ?? null : null;
  }, [tileByCell, subBiomesOf]);
  const editorCityOwners = useMemo(() => cities.filter(city => city.owner_player).map(city => ({ owner: city.owner_player, cityName: city.name })), [cities]);
  const editor = useMapEditor({
    active: editorActive, sessionId, currentTurn: currentTurn ?? 0, playerName,
    baseSubBiome: editorBaseSubBiome,
    parcelAt: m => editorParcelByMicro.get(microKey(m)) ?? null,
    isPassable: cell => { const tile = tileByCell.get(cellKey(cell.gridX, cell.gridY)); return !!tile && tile.is_passable !== false && tile.biome_family !== "sea"; },
    templates: buildingTemplates,
    cityOwners: editorCityOwners,
    armiesAt: (gridX, gridY) => armies.filter(army => { const cell = entityCell(army); return cell.a === gridX && cell.b === gridY; })
      .map(army => ({ owner: army.player_name, men: Number(army.soldiers) || 0, parcelIndex: army.parcel_index ?? null })),
    subBiomeLabel: key => SUB_BIOME_LABEL[key] || key,
    onApplied: async () => { staticTerrainCache.delete(sessionId); await load(); },
  });
  const editorInfo = useMemo((): MicroInfo | null => {
    const m = editor.selected; if (!editorActive || !m) return null;
    const t = tileOfMicro(m); const tile = tileByCell.get(cellKey(t.gridX, t.gridY));
    const parcelRow = cityParcels.find(p => p.grid_x === t.gridX && p.grid_y === t.gridY && p.parcel_index === t.parcelIndex);
    const objects: MicroInfo["objects"] = [];
    cities.forEach(city => { const cell = cityCellOf(city); if (cell.a === t.gridX && cell.b === t.gridY)
      objects.push({ kind: "Město", label: city.name, detail: `${city.owner_player} · ${city.population_total} obyvatel${city.founded_parcel_index === t.parcelIndex ? " · sídlo na tomto políčku" : " · na tomto poli"}` }); });
    if (parcelRow) {
      constructionEntities.filter(e => e.parcel_id === parcelRow.id).forEach(e => objects.push({ kind: e.category === "residential" ? "Čtvrť" : "Stavba", label: e.name, detail: e.status === "completed" ? "hotovo" : "rozestavěno" }));
      const village = villageByParcel.get(parcelRow.id);
      if (village) objects.push({ kind: "Vesnice", label: village.name, detail: `úroveň ${village.level}` });
    }
    nodes.forEach(node => { const cell = entityCell(node); if (cell.a === t.gridX && cell.b === t.gridY && (node.parcel_index === null || node.parcel_index === t.parcelIndex))
      objects.push({ kind: "Uzel", label: node.name, detail: `${node.node_subtype || node.node_type}${node.parcel_index === null ? " · na tomto poli" : ""}` }); });
    armies.forEach(army => { const cell = entityCell(army); if (cell.a === t.gridX && cell.b === t.gridY)
      objects.push({ kind: "Armáda", label: army.name, detail: `${army.player_name} · ${army.soldiers} mužů${army.parcel_index === t.parcelIndex ? " · tábor na tomto políčku" : " · na tomto poli"}` }); });
    roadSegments.forEach(segment => { if ((segment.sub_path_cells || []).some(c => c.gridX === t.gridX && c.gridY === t.gridY && c.parcelY * MICRO_PER_TILE + c.parcelX === t.parcelIndex))
      objects.push({ kind: "Cesta", label: segment.level >= 2 ? "Dlážděná cesta" : "Stezka", detail: `${segment.owner_player} · ${segment.status === "completed" ? "hotová" : "rozestavěná"}` }); });
    return {
      micro: m, gridX: t.gridX, gridY: t.gridY, parcelIndex: t.parcelIndex,
      tile: tile ? { biome: tile.biome_family, owner: tile.owner_player, province: provinceRows.find(p => p.id === tile.province_id)?.name ?? null,
        passable: tile.is_passable !== false, river: !!tile.has_river, coastal: !!tile.coastal, height: tile.mean_height } : null,
      subBiome: editorBaseSubBiome(m), parcel: editorParcelByMicro.get(microKey(m)) ?? null, objects,
    };
  }, [editorActive, editor.selected, tileByCell, cityParcels, cities, cityCellOf, constructionEntities, villageByParcel, nodes, armies, roadSegments, provinceRows, entityCell, editorBaseSubBiome, editorParcelByMicro]);
  const focusEditorMicro = (m: Micro) => {
    const element = viewportRef.current; if (!element) return;
    const point = projectCell("square4", { a: (m.x + .5) / MICRO_PER_TILE - .5, b: (m.y + .5) / MICRO_PER_TILE - .5 }, TILE_SIZE);
    const zoom = Math.max(cameraRef.current.zoom, 2);
    updateCamera({ zoom, pan: { x: element.clientWidth / 2 / zoom - point.x, y: element.clientHeight / 2 / zoom - point.y } }, "now");
  };

  /** Static settlement silhouette: houses, walls, keep — scaled by population. */

  return (
    <div ref={viewportRef} className="relative h-full w-full overflow-hidden bg-map select-none"
      style={{ touchAction: "none" }}
      onContextMenu={(event) => { if (roadDraft.length > 0) event.preventDefault(); }}
      onPointerDown={(event) => {
        pinchRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (pinchRef.current.size === 2) {
          const [a, b] = [...pinchRef.current.values()];
          const rect = event.currentTarget.getBoundingClientRect();
          const camera = cameraRef.current;
          pinchStartRef.current = {
            distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
            zoom: camera.zoom,
            pan: camera.pan,
            center: { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top },
          };
          dragRef.current = null;
          return;
        }
        // While drawing a road the primary button belongs to the route; pan with middle/right button or two fingers.
        if (roadDraft.length > 0 && event.button === 0) { dragRef.current = null; return; }
        // Editor brush/road strokes own the primary button; pan with space, middle button or two fingers.
        if (editor.capturesDrag && event.button === 0) { dragRef.current = null; return; }
        const camera = cameraRef.current;
        dragRef.current = { x: event.clientX, y: event.clientY, panX: camera.pan.x, panY: camera.pan.y, zoom: camera.zoom, moved: false };
      }}
      onPointerMove={(event) => {
        if (pinchRef.current.has(event.pointerId)) pinchRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        const start = pinchStartRef.current;
        if (start && pinchRef.current.size === 2) {
          const [a, b] = [...pinchRef.current.values()];
          const rect = event.currentTarget.getBoundingClientRect();
          const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;
          const nextZoom = clampZoom(start.zoom * (distance / start.distance));
          const center = { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top };
          updateCamera(pinchMapCameraAt({ zoom: start.zoom, pan: start.pan }, start.center, nextZoom, center), "gesture");
          return;
        }
        const drag = dragRef.current; if (!drag) return;
        const dx = event.clientX - drag.x; const dy = event.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
        if (drag.moved) updateCamera({ zoom: drag.zoom, pan: { x: drag.panX + dx / drag.zoom, y: drag.panY + dy / drag.zoom } }, "gesture");
      }}
      onPointerUp={(event) => {
        const shouldSettle = !!pinchStartRef.current || !!dragRef.current?.moved;
        pinchRef.current.delete(event.pointerId);
        if (pinchRef.current.size < 2) pinchStartRef.current = null;
        if (shouldSettle) updateCamera(cameraRef.current, "now");
        window.setTimeout(() => { dragRef.current = null; }, 0);
      }}
      onPointerCancel={(event) => {
        const shouldSettle = !!pinchStartRef.current || !!dragRef.current?.moved;
        pinchRef.current.delete(event.pointerId); pinchStartRef.current = null; dragRef.current = null;
        if (shouldSettle) updateCamera(cameraRef.current, "now");
      }}
      onPointerLeave={(event) => {
        const shouldSettle = !!pinchStartRef.current || !!dragRef.current?.moved;
        pinchRef.current.delete(event.pointerId); pinchStartRef.current = null; dragRef.current = null;
        if (shouldSettle) updateCamera(cameraRef.current, "now");
      }}
      >
      <svg className="h-full w-full" onKeyDownCapture={event => {
        // Game sprites keep their keyboard actions outside editing; in editing they cannot issue an order.
        if (editorActive && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); event.stopPropagation(); }
      }}>
        <defs>
          <pattern id="iso-city-paving" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="matrix(1 .5 -1 .5 0 0)">
            <rect width="4" height="4" fill="var(--map-city-paving)" />
            <path d="M0 0 H4 M0 2 H4 M0 4 H4 M2 0 V2 M0 2 V4 M4 2 V4" fill="none" stroke="var(--map-city-mortar)" strokeWidth=".25" />
            <path d="M.3 .4 H1.7 M2.3 2.4 H3.7" stroke="var(--map-city-paving-light)" strokeWidth=".3" />
          </pattern>
          <filter id="iso-shadow"><feDropShadow dx="0" dy="5" stdDeviation="4" floodOpacity=".35" /></filter>
          <pattern id="iso-city-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="none" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--map-city-own)" strokeWidth="2.4" opacity=".85" />
          </pattern>
          <pattern id="iso-city-hatch-rival" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="none" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--map-city-rival)" strokeWidth="2.4" opacity=".85" />
          </pattern>
          <pattern id="iso-water" width="30" height="8" patternUnits="userSpaceOnUse"><path d="M0 4 Q7 0 15 4 T30 4" fill="none" stroke="var(--map-water-glint)" strokeWidth="1" opacity=".22" /></pattern>
          {Array.from(new Set([...Object.values(TERRAIN_TEX), texDirt])).map(href => (
            <pattern key={href} id={`tex-${href.split("/").pop()?.split(".")[0]}`} width={TILE_SIZE * .6} height={TILE_SIZE * .6} patternUnits="userSpaceOnUse"
              patternTransform="matrix(1 .5 -1 .5 0 0)">
              <image href={href} width={TILE_SIZE * .6} height={TILE_SIZE * .6} preserveAspectRatio="none" />
            </pattern>
          ))}
        </defs>
        <g ref={worldTransformRef} data-map-camera>
          {Array.isArray(terrainRaster) && terrainRaster.map(chunk => <image key={chunk.url} href={chunk.url} x={chunk.x} y={chunk.y} width={chunk.w + .08} height={chunk.h + .08} preserveAspectRatio="none" pointerEvents="none" />)}
          {sortedTiles.map(tile => {
            const cell = tileCell(tile); const point = at(cell.a, cell.b); const colors = BIOMES[tile.biome_family] || BIOMES.plains;
            const active = selected?.id === tile.id;
            const holderCityId = cityByCell.get(cellKey(cell.a, cell.b));
            const inActiveCity = cityLayerCityId && holderCityId === cityLayerCityId;
            const footprint = parcelsByCell.get(cellKey(cell.a, cell.b)) || [];
            const holderCity = holderCityId ? cityById.get(holderCityId) : undefined;
            const holderOwn = holderCity ? holderCity.owner_player === playerName : true;
            const holderColor = holderCity ? (holderOwn ? "var(--map-city-own)" : "var(--map-city-rival)") : colors[1];
            return <g key={tile.id} onClick={(event) => { event.stopPropagation(); if (roadDraft.length > 0) return; if (dragRef.current?.moved) return;
              if (battlePicking) {
                setBattlePicked(list => list.some(c => c.x === cell.a && c.y === cell.b) ? list.filter(c => !(c.x === cell.a && c.y === cell.b)) : [...list, { x: cell.a, y: cell.b }]);
                return;
              }
              if (fieldBattle && fieldBattle.selectedKeys.length) {
                const g = event.currentTarget as SVGGElement; const ctm = g.getScreenCTM(); const svg = g.ownerSVGElement;
                if (!ctm || !svg) return;
                const pt = svg.createSVGPoint(); pt.x = event.clientX; pt.y = event.clientY;
                const loc = pt.matrixTransform(ctm.inverse());
                const lx = (loc.x - point.x) / TILE_SIZE, ly = (loc.y - point.y) * 2 / TILE_SIZE;
                const clamp = (v: number) => Math.max(0, Math.min(MICRO_PER_TILE - 1, Math.floor(v * MICRO_PER_TILE)));
                const px = clamp((lx + ly + 1) / 2), py = clamp((ly + 1 - lx) / 2);
                setFieldBattleClick(o => ({ kind: "micro", x: cell.a * MICRO_PER_TILE + px, y: cell.b * MICRO_PER_TILE + py, shift: event.shiftKey, n: (o?.n ?? 0) + 1 }));
                return;
              }
              if (armyMoveMode && selectedArmy) {
                const g = event.currentTarget as SVGGElement; const ctm = g.getScreenCTM(); const svg = g.ownerSVGElement;
                if (!ctm || !svg) return;
                const pt = svg.createSVGPoint(); pt.x = event.clientX; pt.y = event.clientY;
                const loc = pt.matrixTransform(ctm.inverse());
                const lx = (loc.x - point.x) / TILE_SIZE, ly = (loc.y - point.y) * 2 / TILE_SIZE;
                const clamp = (v: number) => Math.max(0, Math.min(MICRO_PER_TILE - 1, Math.floor(v * MICRO_PER_TILE)));
                const px = clamp((lx + ly + 1) / 2), py = clamp((ly + 1 - lx) / 2);
                setArmyMoveTarget({ x: cell.a * MICRO_PER_TILE + px, y: cell.b * MICRO_PER_TILE + py });
                return;
              }
              if (event.detail >= 2) focusTile(tile); }}
              className={roadDraft.length > 0 || armyMoveMode || battlePicking ? "cursor-crosshair" : "cursor-pointer"}>

              <polygon points={squareDiamondPoints(point, TILE_SIZE)} fill={Array.isArray(terrainRaster) && terrainRaster.length ? "transparent" : colors[0]}
                stroke={active || inActiveCity ? "var(--map-focus)" : holderColor}
                strokeWidth={active ? 3 : inActiveCity ? 2.2 : holderCity ? 1.2 : 0} />
              {!battlePicking && fieldBattle?.status === "deploying" && fieldBattle.zones.own.some(c => c.x === cell.a && c.y === cell.b) && <polygon points={squareDiamondPoints(point, TILE_SIZE * .96)} pointerEvents="none" fill="var(--map-city-own)" opacity=".16" />}
              {!battlePicking && fieldBattle?.status === "deploying" && fieldBattle.zones.enemy.some(c => c.x === cell.a && c.y === cell.b) && !fieldBattle.zones.own.some(c => c.x === cell.a && c.y === cell.b) && <polygon points={squareDiamondPoints(point, TILE_SIZE * .96)} pointerEvents="none" fill="var(--map-city-rival)" opacity=".14" />}
              {(battlePicking ? battlePicked : battlefieldCells ?? []).some(c => c.x === cell.a && c.y === cell.b) && <polygon points={squareDiamondPoints(point, TILE_SIZE)} pointerEvents="none" fill="hsl(var(--destructive) / .18)" stroke="hsl(var(--destructive))" strokeWidth={2.5} strokeDasharray={battlePicking ? "8 5" : undefined} />}
              {cityLayerCityId && !inActiveCity && <polygon points={squareDiamondPoints(point, TILE_SIZE)} pointerEvents="none" fill="var(--map-marker-edge)" opacity=".55" />}
              {holderCity && !active && <polygon points={squareDiamondPoints(point, TILE_SIZE - 3)} fill="none" stroke={holderColor} strokeWidth=".8" opacity=".38" strokeDasharray="5 3" />}
              {showSubBiomes && zoom >= 1.2 && <g pointerEvents="none" opacity={active ? .13 : .035}>
                {Array.from({ length: TILE_PARCEL_COLS - 1 }, (unused, index) => {
                  const fraction = (index + 1) / TILE_PARCEL_COLS;
                  const line = (ax: number, ay: number, bx: number, by: number) =>
                    ({ x1: point.x + (ax - ay) * TILE_SIZE, y1: point.y + (ax + ay - 1) * TILE_SIZE / 2,
                      x2: point.x + (bx - by) * TILE_SIZE, y2: point.y + (bx + by - 1) * TILE_SIZE / 2 });
                  return <g key={`subgrid-${index}`}>
                    <line {...line(fraction, 0, fraction, 1)} stroke="var(--map-label)" strokeWidth=".5" />
                    <line {...line(0, fraction, 1, fraction)} stroke="var(--map-label)" strokeWidth=".5" />
                  </g>;
                })}
              </g>}

              {active && tileParcels.length > 0 && renderTileParcels(point)}
            </g>;
          })}
          {showProvinces && !cityLayerCityId && provinceLayer.edges.length > 0 && <g pointerEvents="none">
            {provinceLayer.edges.map(e => { const pt = at(e.a, e.b); const S = TILE_SIZE;
              const c = [[0,0],[1,0],[1,1],[0,1]].map(([ax, ay]) => ({ x: pt.x + (ax - ay) * S, y: pt.y + (ax + ay - 1) * S / 2 }));
              const [p1, p2] = e.side === 0 ? [c[1], c[2]] : e.side === 1 ? [c[3], c[2]] : e.side === 2 ? [c[0], c[3]] : [c[0], c[1]];
              return <line key={`pb-${e.a}-${e.b}-${e.side}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
                stroke={e.realm ? (e.own ? "var(--map-city-own)" : "var(--map-city-rival)") : "var(--map-label)"}
                strokeWidth={e.realm ? 1.7 : 1} strokeDasharray={e.realm ? undefined : "3 3"} opacity={e.realm ? .58 : .32} strokeLinecap="round" />; })}
            {zoom < 2 && provinceLayer.labels.map(l => { const pt = at(l.a, l.b); const sc = Math.max(.6, Math.min(1.6, 1 / zoom));
              return <text key={`pl-${l.id}`} x={pt.x} y={pt.y} textAnchor="middle" fontSize={9 * sc} fontWeight="700" letterSpacing=".08em"
                fill="var(--map-label)" stroke="var(--map-marker)" strokeWidth={2.2 * sc} paintOrder="stroke" opacity=".85">{l.name.toUpperCase()}</text>; })}
          </g>}
          {roadCatchmentOverlay.length > 0 && <g pointerEvents="none">
            {roadCatchmentOverlay.map(cell => {
              const point = at(cell.a, cell.b);
              return <polygon key={`catch-${cell.a}-${cell.b}`} points={squareDiamondPoints(point, TILE_SIZE - 2)}
                fill="var(--map-focus)" fillOpacity={cell.edge ? .05 : .12}
                stroke="var(--map-focus)" strokeWidth={cell.edge ? 1.6 : .7} strokeDasharray="4 3" opacity=".85" />;
            })}
          </g>}
          {selected && tileParcels.length > 0 && renderSelectedCellSubnodes(at(selectedCell?.a ?? 0, selectedCell?.b ?? 0))}
          {!cityLayerCityId && riverSegments.length > 0 && <g pointerEvents="none">
            {([["var(--map-forest-edge)", 3.2, .26], ["var(--map-water-edge)", 2.3, .55], [`url(#${texId(texWater)})`, 1.6, .82], ["var(--map-water-glint)", .35, .22]] as const).map(([stroke, width, opacity], layer) => (
              <g key={`river-layer-${layer}`} stroke={stroke} strokeWidth={width} strokeLinecap="round" opacity={opacity}>
                {riverSegments.map(segment => <line key={segment.id} x1={segment.from.x} y1={segment.from.y} x2={segment.to.x} y2={segment.to.y} />)}
              </g>
            ))}
          </g>}
          {roadVisualNetwork.segments.map(segment => {
            const paved = segment.level >= 2;
            const width = paved ? 1.15 : .62;
            return <g key={segment.id} pointerEvents="none" opacity={segment.draft ? .58 : 1}>
              <line x1={segment.from.x} y1={segment.from.y} x2={segment.to.x} y2={segment.to.y}
                stroke="var(--map-road-edge)" strokeWidth={width + .55} strokeLinecap="round" opacity=".32" />
              <line x1={segment.from.x} y1={segment.from.y} x2={segment.to.x} y2={segment.to.y}
                stroke={paved ? "var(--map-road-paved)" : `url(#${texId(texDirt)})`} strokeWidth={width} strokeLinecap="round"
                strokeDasharray={segment.draft || !paved ? "2.2 1.6" : undefined} opacity={paved ? .95 : .82} />
              {paved && <line x1={segment.from.x} y1={segment.from.y} x2={segment.to.x} y2={segment.to.y}
                stroke="var(--map-city-paving-light)" strokeWidth=".28" strokeLinecap="round" strokeDasharray=".75 .55" opacity=".72" />}
            </g>;
          })}
          {/* settlements sit above rivers and roads */}
          {sortedTiles.map(tile => {
            if (selected?.id === tile.id && tileParcels.length > 0) return null;
            const cell = tileCell(tile);
            const footprint = parcelsByCell.get(cellKey(cell.a, cell.b)) || [];
            if (!footprint.length) return null;
            const holderCity = cityById.get(cityByCell.get(cellKey(cell.a, cell.b)) || "");
            return <g key={`fp-${tile.id}`} pointerEvents="none">{renderCityFootprint(footprint, at(cell.a, cell.b), holderCity ? holderCity.owner_player === playerName : true, holderCity?.owner_player)}</g>;
          })}
          {roadVisualNetwork.bridges.map(bridge => {
            const point = bridge.point;
            const paved = bridge.level >= 2;
            const length = paved ? 9.2 : 7.4;
            const width = paved ? 3.2 : 2.5;
            return <g key={bridge.id} pointerEvents="none" transform={`translate(${point.x},${point.y}) rotate(${bridge.angle})`} opacity={bridge.draft ? .6 : 1}>
              <rect x={-length / 2} y={-width / 2 - .25} width={length} height={width + .5} rx=".8" fill="var(--map-bridge-shadow)" opacity=".34" />
              <rect x={-length / 2} y={-width / 2} width={length} height={width} rx=".7"
                fill={paved ? "var(--map-bridge-stone)" : "var(--map-bridge-wood)"} stroke="var(--map-road-edge)" strokeWidth=".45" />
              <line x1={-length / 2} y1={-width / 2} x2={length / 2} y2={-width / 2} stroke="var(--map-road-edge)" strokeWidth=".42" />
              <line x1={-length / 2} y1={width / 2} x2={length / 2} y2={width / 2} stroke="var(--map-road-edge)" strokeWidth=".42" />
              {[-.25, 0, .25].map(offset => <line key={offset} x1={length * offset} y1={-width / 2 + .3} x2={length * offset} y2={width / 2 - .3}
                stroke={paved ? "var(--map-city-mortar)" : "var(--map-road-edge)"} strokeWidth=".28" opacity=".7" />)}
            </g>;
          })}
          {!cityLayerCityId && showRoutes && routePolylines.map(route => {
            const points = route.points.map(point => `${point.x},${point.y}`).join(" ");
            const corridorFlows = flowRows.filter(row => row.corridor === route.id);
            const hovered = hoverCorridor === route.id;
            // The clickable band must stay the same size on screen at every zoom level,
            // otherwise a zoomed-out corridor is impossible to hit.
            const hitWidth = Math.max(6, 16 / zoom);
            return <g key={route.id}>
              <polyline points={points} fill="none" stroke="var(--map-focus)"
                strokeWidth={hovered ? 3.2 : 1.9} strokeLinecap="round"
                strokeLinejoin="round" opacity={hovered ? 1 : .9} className="iso-active-route" pointerEvents="none" />
              {corridorFlows.length > 0 && <polyline points={points} fill="none" stroke="transparent" strokeWidth={hitWidth}
                strokeLinecap="round" style={{ cursor: "pointer" }}
                onPointerEnter={() => setHoverCorridor(route.id)}
                onPointerLeave={() => setHoverCorridor(current => (current === route.id ? null : current))}
                onClick={event => { event.stopPropagation(); setOpenCorridor(route.id); }}>
                <title>{`Obchodní trasa · ${corridorFlows.length} toků — klikni pro detail`}</title>
              </polyline>}
            </g>;
          })}


          {showNodes && nodes.map(node => {
            if (node.node_type === "primary_city" || node.node_type === "secondary_city") return null;
            const cell = entityCell(node);
            if (cityLayerCityId && cityByCell.get(cellKey(cell.a, cell.b)) !== cityLayerCityId) return null;
            if (cityLayerCityId && selectedCell && (cell.a !== selectedCell.a || cell.b !== selectedCell.b)) return null;
            const openNode = () => {
              const tile = tiles.find(candidate => { const candidateCell = tileCell(candidate); return candidateCell.a === cell.a && candidateCell.b === cell.b; });
              if (!tile) return;
              focusTile(tile, cityByCell.get(cellKey(cell.a, cell.b)));
              setSelectedNodeId(node.id);
              if (node.parcel_index !== null) {
                const parcel = tileParcels.find(item => item.parcel_index === node.parcel_index);
                if (parcel) setSelectedParcelId(parcel.id);
              }
            };
            return <g key={node.id} role="button" tabIndex={0} aria-label={`Otevřít uzel ${node.name}`} className="cursor-pointer" pointerEvents={roadDraft.length > 0 ? "none" : "auto"}
              onClick={event => { event.stopPropagation(); openNode(); }}
              onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openNode(); } }}>
              {renderNodeCompound(node, at(cell.a, cell.b))}
            </g>;
          })}
          {cities.map(city => {
            const cell = cityCellOf(city); const point = at(cell.a, cell.b);
            const own = city.owner_player === playerName;
            // Legacy/onboarding cities have no physical footprint. Keep their recorded
            // location visible, without claiming land or generating parcels on map mount.
            const needsMarker = !cityParcels.some(parcel => parcel.city_id === city.id && parcel.claim_kind !== "worked");
            if (cityLayerCityId === city.id) return null;
            // Sit the silhouette on the seat parcel so founding position is visible.
            const seat = city.founded_parcel_index;
            const seatOffset = seat === null || seat === undefined ? { x: 0, y: 0 } : (() => {
              const px = (seat % TILE_PARCEL_COLS + .5) / TILE_PARCEL_COLS;
              const py = (Math.floor(seat / TILE_PARCEL_COLS) + .5) / TILE_PARCEL_ROWS;
              return { x: (px - py) * TILE_SIZE, y: (px + py - 1) * TILE_SIZE / 2 };
            })();
            const openCityLayer = () => {
              const exactTile = tiles.find(candidate => { const candidateCell = tileCell(candidate); return candidateCell.a === cell.a && candidateCell.b === cell.b; });
              const fallbackTile = exactTile || tiles.reduce<Tile | undefined>((closest, candidate) => {
                if (!closest) return candidate;
                const candidateCell = tileCell(candidate); const closestCell = tileCell(closest);
                return gridDistance("square4", candidateCell, cell) < gridDistance("square4", closestCell, cell) ? candidate : closest;
              }, undefined);
              if (fallbackTile) focusTile(fallbackTile, city.id);
            };
            return <g key={city.id} data-map-city={city.id} role="button" aria-label={`Vstoupit do města ${city.name}`} tabIndex={0} transform={`translate(${point.x + seatOffset.x},${point.y + seatOffset.y - 16})`} className="cursor-pointer" pointerEvents={roadDraft.length > 0 ? "none" : "auto"} onClick={(event) => { event.stopPropagation(); if (event.detail < 2 || dragRef.current?.moved) return; openCityLayer(); }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openCityLayer(); } }}>
              <title>{city.name}</title>
              {needsMarker && <g data-city-fallback-marker>
                <ellipse cx="0" cy="16" rx="19" ry="7" fill="var(--map-marker)" stroke={own ? "var(--map-city-own)" : "var(--map-city-rival)"} strokeWidth="1.5" />
                <image href={spriteHamlet} x="-24" y="-24" width="48" height="48" pointerEvents="none" />
                {city.grid_x === null || city.grid_y === null ? <title>Osada bez vyměřených parcel · uložená poloha {cell.a}, {cell.b}</title> : null}
              </g>}
              {showLabels && (needsMarker || zoom >= LABEL_ZOOM || own || cityLayerCityId === city.id) && (() => {
                const labelScale = Math.max(.5, Math.min(1.25, 1 / zoom));
                const half = Math.max(20, city.name.length * 2.7);
                return <g transform={`translate(0,26) scale(${labelScale})`} pointerEvents="none">
                  <rect x={-half} y="0" width={half * 2} height="12" rx="2" fill="var(--map-marker)" stroke={own ? "var(--map-city-own)" : "var(--map-city-rival)"} strokeWidth=".8" opacity=".9" />
                  <text y="8.6" textAnchor="middle" fill="var(--map-label)" fontSize="7.5" fontWeight="700">{city.name}</text>
                </g>;
              })()}
              {city.population_total > city.housing_capacity && <path d="M-27 -11 L-22 -20 L-17 -11 Z" fill="var(--map-focus)"><title>Tlak na růst</title></path>}
            </g>;
          })}
          {armyMoveMode && selectedArmy && selectedArmyMicro && <ArmyMoveOverlay start={selectedArmyMicro} terrainAt={microTerrainAt} waypoints={armyWaypoints} committed={false}
            isDrag={() => !!dragRef.current?.moved} onPick={setArmyMoveTarget} />}
          {armyMovePlan && armyMovePlan.path.length > 0 && (() => {
            const microPoint = (m: Micro) => {
              const t = tileOfMicro(m); const c = at(t.gridX, t.gridY);
              const px = (m.x - t.gridX * MICRO_PER_TILE + .5) / MICRO_PER_TILE, py = (m.y - t.gridY * MICRO_PER_TILE + .5) / MICRO_PER_TILE;
              return { x: c.x + (px - py) * TILE_SIZE, y: c.y + (px + py - 1) * TILE_SIZE / 2 };
            };
            const pts = armyMovePlan.path.map(microPoint);
            const end = pts[pts.length - 1];
            const tgt = armyPlanTarget ? microPoint(armyPlanTarget) : null;
            return <g pointerEvents="none" data-army-move-plan>
              <polyline points={pts.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke="var(--map-marker)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity=".7" />
              <polyline points={pts.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke="var(--map-focus)" strokeWidth="2" strokeDasharray="5 3" strokeLinecap="round" strokeLinejoin="round" />
              {pts.slice(1).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="1.6" fill="var(--map-focus)" />)}
              {armyWaypoints.slice(0, -1).map((w, i) => { const p = microPoint(w); return <g key={`wp${i}`}><circle cx={p.x} cy={p.y} r="4" fill="var(--map-label-edge)" stroke="var(--map-focus)" strokeWidth="1.5" /><text x={p.x} y={p.y + 2.5} textAnchor="middle" fontSize="6" fontWeight="700" fill="var(--map-focus)">{i + 1}</text></g>; })}
              <circle cx={end.x} cy={end.y} r="4.5" fill="none" stroke="var(--map-focus)" strokeWidth="2" />
              {tgt && !armyMovePlan.reachedTarget && <line x1={end.x} y1={end.y} x2={tgt.x} y2={tgt.y} stroke="var(--map-city-rival)" strokeWidth="1.4" strokeDasharray="3 3" opacity=".8" />}
              {tgt && !armyMovePlan.reachedTarget && <circle cx={tgt.x} cy={tgt.y} r="3.5" fill="none" stroke="var(--map-city-rival)" strokeWidth="1.5" strokeDasharray="2 2" />}
            </g>;
          })()}
          {(() => { siegeSpotRef.current = (lead, unitKey, order) => {
            const sg = siegeScene.sieges.find(x => (x.attacker_player === lead.player_name || x.defender_player === lead.player_name) && (() => { const c = cities.find(cc => cc.id === x.city_id); if (!c || c.grid_x == null || c.grid_y == null) return false; const ac = entityCell(lead); return Math.max(Math.abs((lead.grid_x ?? ac.a) - c.grid_x), Math.abs((lead.grid_y ?? ac.b) - c.grid_y)) <= 1; })());
            if (!sg) return null; const city = cities.find(cc => cc.id === sg.city_id)!; const p = at(city.grid_x!, city.grid_y!);
            // Inside the walls a squad stands on its own city micro-square (persisted by the turn resolution).
            const inside = sg.last_report?.positions?.[unitKey];
            if (typeof inside === "number") return { ...cityParcelPoint(p, inside), ram: false };
            const o = siegeScene.orders.find(x => x.unit_key === unitKey); const n = sg.walls.length || 4;
            const jitter = (k: number) => ({ x: ((k * 37) % 9 - 4) * 1.6, y: ((k * 53) % 7 - 3) * 1.1 });
            if (o?.target?.kind === "wall") { const a = -Math.PI / 4 + (o.target.segment / n) * Math.PI * 2;
              // Squads on the same wall section line up side by side along the wall (tangent direction), like a siege line.
              const mates = siegeScene.orders.filter(x => x.target?.kind === "wall" && x.target.segment === o.target.segment);
              const rank = Math.max(0, mates.findIndex(x => x.unit_key === unitKey));
              const t = (rank - (mates.length - 1) / 2) * 8; const j = jitter(order);
              return { x: p.x + Math.cos(a) * TILE_SIZE * .95 + Math.cos(a + Math.PI / 2) * t + j.x * .3, y: p.y + Math.sin(a) * TILE_SIZE * .48 + Math.sin(a + Math.PI / 2) * t * .5 + j.y * .3, ram: !sg.walls.find(w => w.id === o.target.segment)?.breached }; }
            // Squad without a siege action this turn rests in the siege camp.
            return { x: NaN, y: NaN, ram: false, camp: true };
          }; return null; })()}
          {!cityLayerCityId && fieldBattle && fieldBattle.units.length > 0 && (() => {
            const microPoint = (x: number, y: number) => {
              const gx = Math.floor(x / MICRO_PER_TILE), gy = Math.floor(y / MICRO_PER_TILE); const c = at(gx, gy);
              const px = (x - gx * MICRO_PER_TILE + .5) / MICRO_PER_TILE, py = (y - gy * MICRO_PER_TILE + .5) / MICRO_PER_TILE;
              return { x: c.x + (px - py) * TILE_SIZE, y: c.y + (px + py - 1) * TILE_SIZE / 2 };
            };
            const placed = fieldBattle.units.filter(u => u.x !== null && u.y !== null && u.status === "ready")
              .map(u => ({ u, p: microPoint(u.x!, u.y!) })).sort((a, b) => a.p.y - b.p.y);
            const byKey = new Map(placed.map(o => [o.u.key, o]));
            const selSet = new Set(fieldBattle.selectedKeys);
            const ATTACKY = new Set(["ATTACK", "CHARGE", "VOLLEY"]);
            const TYPE_CZ: Record<string, string> = { MILITIA: "milice", SPEARMEN: "kopiníci", SWORDSMEN: "šermíři", AXEMEN: "sekerníci", ARCHERS: "lučištníci", SLINGERS: "prakovníci", JAVELINERS: "oštěpaři", LIGHT_CAVALRY: "lehká jízda", HEAVY_CAVALRY: "těžká jízda", ELITE_GUARD: "elitní garda", ENGINEERS: "ženisté" };
            return <g data-field-battle-units>
              <BattleAttackEffects battleId={fieldBattle.id} round={fieldBattle.reportRound} events={fieldBattle.events} units={fieldBattle.units} project={microPoint} />
              {fieldBattle.reach.map((c, i) => {
                const p = microPoint(c.x, c.y);
                const dx = TILE_SIZE / MICRO_PER_TILE * .9, dy = dx / 2;
                const color = fieldBattle.reachKind === "range" ? "var(--map-city-rival)" : "var(--map-focus)";
                return <g key={`r${i}`} pointerEvents="none">
                  <path d={`M${p.x} ${p.y - dy} L${p.x + dx} ${p.y} L${p.x} ${p.y + dy} L${p.x - dx} ${p.y} Z`} fill={color} fillOpacity=".3" stroke="var(--map-marker-edge)" strokeWidth="1.5" />
                  <path d={`M${p.x} ${p.y - dy} L${p.x + dx} ${p.y} L${p.x} ${p.y + dy} L${p.x - dx} ${p.y} Z`} fill="none" stroke={color} strokeWidth=".8" />
                  <circle cx={p.x} cy={p.y} r="1.1" fill={color} stroke="var(--map-marker-edge)" strokeWidth=".5" />
                </g>;
              })}
              {fieldBattle.orders.map(o => { const from = byKey.get(o.key); if (!from) return null;
                const to = o.to ? microPoint(o.to.x, o.to.y) : o.target ? byKey.get(o.target)?.p : undefined; if (!to) return null;
                const col = ATTACKY.has(o.kind) ? "var(--map-city-rival)" : "var(--map-focus)";
                const ang = Math.atan2(to.y - from.p.y, to.x - from.p.x);
                return <g key={`o${o.key}`} pointerEvents="none"><line x1={from.p.x} y1={from.p.y} x2={to.x} y2={to.y} stroke={col} strokeWidth="1.3" strokeDasharray={o.kind === "MOVE" ? "3 2" : undefined} />
                  <path d={`M${to.x} ${to.y} L${to.x - Math.cos(ang - .5) * 4} ${to.y - Math.sin(ang - .5) * 4} L${to.x - Math.cos(ang + .5) * 4} ${to.y - Math.sin(ang + .5) * 4} Z`} fill={col} />
                  <text x={from.p.x} y={from.p.y - 12} textAnchor="middle" fontSize="5" fontWeight="700" fill={col}>{o.cmd ?? o.seq}</text></g>; })}
              {placed.map(({ u, p }) => {
                const banner = u.side === "attacker" ? "var(--map-city-rival)" : "var(--map-city-own)";
                const sel = selSet.has(u.key); const mineSide = u.side === fieldBattle.activeSide;
                const ord = fieldBattle.orders.find(o => o.key === u.key);
                const horse = u.type === "LIGHT_CAVALRY" || u.type === "HEAVY_CAVALRY";
                return <g key={u.key} transform={`translate(${p.x},${p.y})`} style={{ transition: "transform .6s ease" }} className="cursor-pointer"
                  onClick={e => { e.stopPropagation(); if (!dragRef.current?.moved) setFieldBattleClick(o => ({ kind: "unit", key: u.key, shift: e.shiftKey, n: (o?.n ?? 0) + 1 })); }}>
                  <ellipse cx="0" cy=".4" rx="4.5" ry="2.3" fill={sel ? "var(--map-focus)" : "none"} fillOpacity=".35" stroke={sel ? "var(--map-focus)" : mineSide ? banner : "transparent"} strokeWidth={sel ? .9 : .45} />
                  <ArmySquad men={u.men} kind={horse ? "horse" : "foot"} banner={banner} active={sel} formation={u.formation} unitType={u.type} />
                  <rect x="-3.5" y="-5.5" width="7" height=".8" fill="var(--map-marker-edge)" opacity=".7" />
                  <rect x="-3.5" y="-5.5" width={7 * Math.max(0, Math.min(100, u.morale)) / 100} height=".8" fill={u.morale < 35 ? "var(--map-city-rival)" : banner} />
                  <title>{`${u.side === "attacker" ? "Útočník" : "Obránce"} · ${TYPE_CZ[u.type] ?? u.type} · ${u.men} mužů · morálka ${u.morale} % · únava ${u.fatigue}${u.ammo ? ` · munice ${u.ammo}` : ""} · formace ${u.formation}${ord ? ` · rozkaz ${ord.kind}` : ""}`}</title>
                </g>; })}
            </g>;
          })()}
          {!cityLayerCityId && armyGroups.filter(group => !group.list.some(a => fieldBattleStacks.has(a.id))).map(group => {
            const point = at(group.cell.a, group.cell.b);
            const lead = group.list[0];
            const own = lead.player_name === playerName;
            const stacked = group.list.length;
            const active = group.list.some(army => army.id === selectedArmyId);
            const banner = own ? "var(--map-city-own)" : "var(--map-city-rival)";
            // The camp sits on concrete sub-parcels; size of the army decides how many it takes.
            const anchor = lead.parcel_index ?? fallbackArmyParcel(lead.id);
            const camp = armyCampParcels(anchor, armyParcelFootprint(group.list.reduce((sum, army) => sum + army.soldiers, 0)));
            const centreOf = (index: number) => {
              const px = (index % TILE_PARCEL_COLS + .5) / TILE_PARCEL_COLS;
              const py = (Math.floor(index / TILE_PARCEL_COLS) + .5) / TILE_PARCEL_ROWS;
              return { x: (px - py) * TILE_SIZE, y: (px + py - 1) * TILE_SIZE / 2 };
            };
            const seat = camp.reduce((sum, index) => { const c = centreOf(index); return { x: sum.x + c.x / camp.length, y: sum.y + c.y / camp.length }; }, { x: 0, y: 0 });
            const openArmy = () => { setSelectedArmyId(lead.id); setSelected(null); setCityLayerCityId(null); onDetailOpenChange?.(true); };
            return <g key={group.key} data-map-army={lead.id} role="button" tabIndex={0} aria-label={`Armáda ${lead.name}`}
              pointerEvents={roadDraft.length > 0 || armyMoveMode ? "none" : "auto"}
              className="cursor-pointer outline-none focus:outline-none"
              onClick={(event) => { event.stopPropagation(); if (event.detail >= 2 && !dragRef.current?.moved) openArmy(); }}
              onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openArmy(); } }}>
              {(() => {
                const total = group.list.reduce((sum, army) => sum + army.soldiers, 0);
                const kind = squadKind(lead.formation_type);
                return camp.map((index, order) => ({ index, order, men: Math.min(MAX_MEN_PER_MICRO, Math.max(0, total - order * MAX_MEN_PER_MICRO)), c: centreOf(index) }))
                  .sort((a, b) => a.c.y - b.c.y)
                  .map(({ index, men, c, order }) => { const unitKey = `${lead.id}:${order}`;
                    const pickable = !!siegeView && stacked === 1 && lead.id === selectedArmyId && men > 0;
                    const picked = pickable && siegeUnitKey === unitKey;
                    const hasOrder = pickable && siegeView!.orders.some(o => o.unit_key === unitKey);
                    const spot0 = siegeSpot(lead, unitKey, order); const camping = !!spot0?.camp || group.list.some(a => battleCampStacks.has(a.id)); const spot = camping ? null : spot0;
                    const sx = spot ? spot.x : point.x + c.x, sy = spot ? spot.y : point.y + c.y;
                    if (camping && !picked) return <g key={`s${index}`} transform={`translate(${sx},${sy})`}
                      onClick={pickable ? (e) => { e.stopPropagation(); if (!dragRef.current?.moved) setSiegeUnitKey(k => k === unitKey ? null : unitKey); } : undefined}>
                      {pickable && hasOrder && <ellipse cx="0" cy=".4" rx="4.5" ry="2.3" fill="none" stroke="var(--map-city-own)" strokeWidth="1.2" />}
                      <SiegeCampProp variant={order} banner={banner} /><title>{`Oddíl ${order + 1} v táboře · ${men} mužů`}</title></g>;
                    return <g key={`s${index}`} transform={`translate(${sx},${sy})`} style={{ transition: "transform .6s ease" }}
                      onClick={pickable ? (e) => { e.stopPropagation(); if (!dragRef.current?.moved) setSiegeUnitKey(k => k === unitKey ? null : unitKey); } : undefined}>
                      {pickable && <ellipse cx="0" cy=".4" rx="4.5" ry="2.3" fill={picked ? "var(--map-focus)" : "none"} fillOpacity=".35" stroke={picked ? "var(--map-focus)" : hasOrder ? "var(--map-city-own)" : "transparent"} strokeWidth="1.2" />}
                      <ArmySquad men={men} kind={kind} banner={banner} active={active} formation={lead.battle_formation} />
                    </g>; });
              })()}
              <g transform={`translate(${point.x + seat.x + 4},${point.y + seat.y - 2}) scale(.62)`} filter="url(#iso-shadow)">
                <ArmyStandard name={lead.name} soldiers={group.list.reduce((sum, army) => sum + army.soldiers, 0)} unitCount={lead.unit_count} morale={lead.morale} banner={banner} active={active} />
                {stacked > 1 && <g transform="translate(11,-18) scale(.75)">
                  <circle r="7" fill="var(--map-marker)" stroke={banner} strokeWidth="1.2" />
                  <text textAnchor="middle" y="2.6" fontSize="7.5" fontWeight="700" fill="var(--map-label)">{stacked}</text>
                </g>}
                <title>{`${lead.name} · pole ${group.cell.a}, ${group.cell.b} · ${camp.length} sub-čtverců`}</title>
              </g>
            </g>;
          })}
          {!cityLayerCityId && siegeScene.sieges.map(sg => {
            // Garrison squads inside the besieged city, each on its micro-square; clickable as targets for an adjacent attacker.
            const city = cities.find(c => c.id === sg.city_id); if (!city || city.grid_x == null || city.grid_y == null) return null;
            const p = at(city.grid_x, city.grid_y); const pos = sg.last_report?.positions || {}; const roster = sg.last_report?.roster || {};
            const own = sg.defender_player === playerName; const banner = own ? "var(--map-city-own)" : "var(--map-city-rival)";
            return <g key={`garr-${sg.id}`} data-siege-garrison>{Object.entries(pos).filter(([k]) => k.startsWith("garrison:"))
              .map(([k, i]) => ({ k, i: Number(i), c: cityParcelPoint(p, Number(i)) })).sort((a, b) => a.c.y - b.c.y).map(({ k, c }) => {
                const canHit = !!siegeView && siegeView.cityId === sg.city_id && siegeView.mySide === "attacker" && !!siegeUnitKey;
                const pick = siegeView?.mySide === "defender" && siegeView.cityId === sg.city_id && own;
                return <g key={k} transform={`translate(${c.x},${c.y})`} className={canHit || pick ? "cursor-crosshair" : ""}
                  onClick={canHit ? (e) => { e.stopPropagation(); setSiegeMapOrder(o => ({ unitKey: siegeUnitKey!, target: { kind: "unit", key: k }, n: (o?.n ?? 0) + 1 })); setSiegeUnitKey(null); }
                    : pick ? (e) => { e.stopPropagation(); setSiegeUnitKey(x => x === k ? null : k); } : undefined}>
                  {siegeUnitKey === k && <ellipse cx="0" cy=".4" rx="4.5" ry="2.3" fill="var(--map-focus)" fillOpacity=".35" stroke="var(--map-focus)" strokeWidth="1.2" />}
                  <ArmySquad men={Number(roster[k] ?? 200)} kind="foot" banner={banner} active={false} />
                  <title>{`Posádka · oddíl ${Number(k.split(":")[1]) + 1} · ${roster[k] ?? "?"} mužů`}</title>
                </g>; })}</g>;
          })}
          {!cityLayerCityId && siegeView && siegeUnitKey && (() => {
            // Squad inside the walls: click a city micro-square to advance one square per turn towards it.
            const sg = siegeScene.sieges.find(x => x.city_id === siegeView.cityId); const city = cities.find(c => c.id === siegeView.cityId);
            if (!sg || !city || city.grid_x == null || city.grid_y == null || typeof sg.last_report?.positions?.[siegeUnitKey] !== "number") return null;
            const p = at(city.grid_x, city.grid_y); const occ = new Map(Object.entries(sg.last_report.positions).map(([k, i]) => [Number(i), k]));
            return <g data-siege-squares>{Array.from({ length: 36 }, (_, i) => { const px = i % 6, py = Math.floor(i / 6);
              const pt = (fx: number, fy: number) => { const x = (px + fx) / 6, y = (py + fy) / 6; return `${p.x + (x - y) * TILE_SIZE},${p.y + (x + y - 1) * TILE_SIZE / 2}`; };
              const who = occ.get(i); const mine = who === siegeUnitKey;
              return <polygon key={i} points={[pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)].join(" ")} fill={mine ? "var(--map-focus)" : "transparent"} fillOpacity=".25"
                stroke="var(--map-focus)" strokeOpacity=".35" strokeWidth=".5" className="cursor-pointer"
                onClick={e => { e.stopPropagation(); if (who && who.startsWith("garrison:") === (siegeView.mySide === "attacker")) { setSiegeMapOrder(o => ({ unitKey: siegeUnitKey, target: { kind: "unit", key: who }, n: (o?.n ?? 0) + 1 })); setSiegeUnitKey(null); return; }
                  if (who) { setSiegeUnitKey(who === siegeUnitKey ? null : who); return; }
                  setSiegeMapOrder(o => ({ unitKey: siegeUnitKey, target: { kind: "move", parcel: i }, n: (o?.n ?? 0) + 1 })); setSiegeUnitKey(null); }}>
                <title>{who ? (mine ? "Vybraný oddíl" : "Obsazené pole") : "Postoupit sem (1 pole za kolo)"}</title></polygon>; })}</g>;
          })()}
          {!cityLayerCityId && siegeView && siegeView.mySide === "attacker" && siegeUnitKey && (() => {
            const city = cities.find(c => c.id === siegeView.cityId); if (!city || city.grid_x == null || city.grid_y == null) return null;
            const p = at(city.grid_x, city.grid_y); const n = siegeView.walls.length;
            const send = (target: any) => { setSiegeMapOrder(o => ({ unitKey: siegeUnitKey, target, n: (o?.n ?? 0) + 1 })); setSiegeUnitKey(null); };
            return <g data-siege-targets>
              {siegeView.walls.map((w, i) => { const a = -Math.PI / 4 + (i / n) * Math.PI * 2; const x = p.x + Math.cos(a) * TILE_SIZE * .7, y = p.y + Math.sin(a) * TILE_SIZE * .35;
                return <g key={w.id} transform={`translate(${x},${y})`} className="cursor-crosshair" role="button" aria-label={w.breached ? `Projít průlomem: ${w.name}` : `Poslat na ${w.name}`}
                  onClick={e => { e.stopPropagation(); send({ kind: "wall", segment: w.id }); }}>
                  <circle r="6" fill="var(--map-marker)" stroke={w.breached ? "var(--map-city-rival)" : "var(--map-focus)"} strokeWidth="1.6" opacity=".95" />
                  <text y="2.4" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="var(--map-label)">{w.breached ? "✕" : i + 1}</text>
                  <title>{w.breached ? `${w.name} · prolomena — klikni a oddíl projde do města` : `Zaútočit na ${w.name}`}</title>
                </g>; })}
            </g>;
          })()}
          {showAtlas && atlasDeposits && <g pointerEvents="none">
            {sortedTiles.map(tile => {
              if (tile.biome_family === "sea") return null;
              const cell = tileCell(tile); const point = at(cell.a, cell.b);
              const deposits = atlasDeposits.get(`${cell.a},${cell.b}`) ?? null;
              return <g key={`atlas-${tile.id}`}>{subBiomesOf(tile, cell.a, cell.b).map(spec => {
                const c = microAtlasCell(spec.subBiome, tile.biome_family, deposits);
                const pick = atlasFocus ? c.all.find(x => x.kind === atlasFocus) : c.top ? { kind: c.top, p: c.p } : null;
                if (!pick) return null;
                return <polygon key={spec.parcelIndex} points={parcelQuad(point, spec.parcelX, spec.parcelY)} fill={atlasColor(pick.kind)}
                  fillOpacity={.12 + .78 * pick.p} stroke="var(--map-label-edge)" strokeOpacity=".35" strokeWidth=".4" />;
              })}</g>;
            })}
          </g>}
          {/* top-most drawing layer: sub-parcels of passable cells catch every click and drag */}
          {roadDraft.length > 0 && <g>
            {sortedTiles.map(tile => {
              if (tile.is_passable === false || tile.biome_family === "sea") return null;
              const cell = tileCell(tile); const point = at(cell.a, cell.b);
              return <g key={`road-hit-${tile.id}`}>
                {Array.from({ length: TILE_PARCEL_COLS * TILE_PARCEL_ROWS }, (unused, parcelIndex) => {
                  const parcelX = parcelIndex % TILE_PARCEL_COLS; const parcelY = Math.floor(parcelIndex / TILE_PARCEL_COLS);
                  const next: SubRoadCell = { gridX: cell.a, gridY: cell.b, parcelX, parcelY };
                  return <polygon key={parcelIndex} points={parcelQuad(point, parcelX, parcelY)} fill="transparent" stroke="transparent"
                    className="cursor-crosshair" role="button" aria-label={`Vést cestu přes pole ${cell.a}, ${cell.b} podčtverec ${parcelIndex + 1}`}
                    onPointerDown={event => { if (event.button !== 0) return; event.stopPropagation(); extendRoadDraft(next); }}
                    onPointerEnter={event => { if (event.buttons === 1) extendRoadDraft(next); }}
                    onClick={event => event.stopPropagation()} />;
                })}
              </g>;
            })}
          </g>}
          {editorActive && <MapEditorSvgLayer editor={editor} tileSize={TILE_SIZE} subBiomeColor={key => SUB_BIOME_COLOR[key] || "var(--map-plains)"} buildable={editorBuildable.filter(m => editorParcelByMicro.get(microKey(m))?.owner === editor.owner)} />}
        </g>

      </svg>
      {editorActive && <MapEditorPanels editor={editor} sessionId={sessionId} worldName={worldName} currentTurn={currentTurn ?? 0}
        templates={buildingTemplates} info={editorInfo} subBiomeLabel={key => SUB_BIOME_LABEL[key] || key}
        subBiomeColor={key => SUB_BIOME_COLOR[key] || "var(--map-plains)"} onFocusMicro={focusEditorMicro} onClose={() => onEditorClose?.()} />}

      <div className={`map-floating-control absolute right-3 z-50 flex items-center gap-1 p-1 ${isMobile ? (editorActive || (selectedArmy && !armyPanelCollapsed) ? "hidden" : selected ? "bottom-[66vh]" : "bottom-20") : "bottom-4"}`}>
        <Button size="icon" variant="ghost" aria-label="Oddálit" onClick={() => zoomBy(1 / 1.3)}><Minus className="h-4 w-4" /></Button>
        <Button size="icon" variant="ghost" aria-label="Celá mapa" onClick={home}><Home className="h-4 w-4" /></Button>
        <Button size="icon" variant="ghost" aria-label="Přiblížit" onClick={() => zoomBy(1.3)}><Plus className="h-4 w-4" /></Button>
        <span className="mx-1 h-5 w-px bg-border" />
        <Button size="icon" variant={showRoutes ? "secondary" : "ghost"} aria-label={showRoutes ? "Skrýt toky a cesty" : "Zobrazit toky a cesty"} aria-pressed={showRoutes} onClick={() => setShowRoutes(value => !value)}><RouteIcon className={`h-4 w-4 ${showRoutes ? "" : "opacity-40"}`} /></Button>
        <Button size="icon" variant={showNodes ? "secondary" : "ghost"} aria-label={showNodes ? "Skrýt uzly" : "Zobrazit uzly"} aria-pressed={showNodes} onClick={() => setShowNodes(value => !value)}><Landmark className={`h-4 w-4 ${showNodes ? "" : "opacity-40"}`} /></Button>
        <Button size="icon" variant={showLabels ? "secondary" : "ghost"} aria-label={showLabels ? "Skrýt názvy měst" : "Zobrazit názvy měst"} aria-pressed={showLabels} onClick={() => setShowLabels(value => !value)}><Flag className={`h-4 w-4 ${showLabels ? "" : "opacity-40"}`} /></Button>
        <Button size="icon" variant={showSubBiomes ? "secondary" : "ghost"} aria-label={showSubBiomes ? "Skrýt subbiomy" : "Zobrazit subbiomy"} aria-pressed={showSubBiomes} onClick={() => setShowSubBiomes(value => !value)}><Grid3x3 className={`h-4 w-4 ${showSubBiomes ? "" : "opacity-40"}`} /></Button>
        <Button size="icon" variant={showProvinces ? "secondary" : "ghost"} aria-label={showProvinces ? "Skrýt hranice provincií" : "Zobrazit hranice provincií"} aria-pressed={showProvinces} onClick={() => setShowProvinces(value => !value)}><Shield className={`h-4 w-4 ${showProvinces ? "" : "opacity-40"}`} /></Button>
        {isAdmin && <Button size="icon" variant={showAtlas ? "secondary" : "ghost"} aria-label={showAtlas ? "Skrýt mapu surovin" : "Admin: mapa surovin"} title="★ Admin: mapa surovin" aria-pressed={showAtlas} onClick={() => setShowAtlas(v => !v)}><Gem className={`h-4 w-4 ${showAtlas ? "" : "opacity-40"}`} /></Button>}
      </div>
      {showAtlas && <div className="map-floating-control absolute bottom-20 left-3 z-50 max-h-[70%] w-64 overflow-y-auto p-3 text-xs">
        <div className="mb-1 flex items-center gap-2"><Gem className="h-4 w-4 text-primary" /><strong className="mr-auto">★ Mapa surovin</strong>
          <Button size="icon" variant="ghost" className="h-6 w-6" aria-label="Zavřít mapu surovin" onClick={() => setShowAtlas(false)}><X className="h-3 w-3" /></Button></div>
        {!atlasDeposits ? <div className="flex items-center gap-2 py-2"><Loader2 className="h-3 w-3 animate-spin" />Načítám…</div> : <>
          <p className="mb-2 text-muted-foreground">Barva = možná surovina mikročtverce, sytost = pravděpodobnost nálezu (plná = jistá, slabá = vzácná šance). Bez filtru ukazuje nejlepší vzácnou šanci; jisté suroviny jen tam, kde žádná šance není. Obarvená ruda nebo žula není potvrzené ložisko: makroložisko na velkém poli výskyt jen umožňuje a průzkum mikročtverce může skončit bez nálezu. Kliknutím na surovinu zobrazíš jen její šance.</p>
          <div className="grid grid-cols-2 gap-1">
            {ATLAS_KINDS.map(kind => <button key={kind} type="button" onClick={() => setAtlasFocus(f => f === kind ? null : kind)}
              className={`flex items-center gap-1.5 rounded px-1 py-0.5 text-left ${atlasFocus === kind ? "bg-secondary" : atlasFocus ? "opacity-50" : ""}`}>
              <span className="h-3 w-3 shrink-0 rounded-sm border border-border" style={{ background: atlasColor(kind) }} />{MICRO_RESOURCE_LABEL[kind]}</button>)}
          </div>
          <div className="mt-2 flex items-center gap-1 text-muted-foreground"><span>10 %</span><span className="h-2 flex-1 rounded" style={{ background: "linear-gradient(90deg, hsl(var(--foreground) / .15), hsl(var(--foreground) / .9))" }} /><span>100 %</span></div>
        </>}
      </div>}
      <div className="hidden">
      </div>
      <div className={`map-floating-control absolute left-3 top-3 z-20 items-center gap-2 px-2.5 py-1.5 ${editorActive ? "hidden" : "flex"} ${isMobile ? "text-[10px]" : "text-xs"}`}><Layers3 className="h-4 w-4 text-primary"/><span>Čtvercová síť · izometrické zobrazení</span></div>
      {/* rendered straight into the page body: app chrome (tabs, docks) would swallow the clicks */}
      {roadDraft.length > 0 && createPortal(<div className={`map-floating-control fixed left-1/2 z-[200] w-[min(92vw,560px)] -translate-x-1/2 p-3 ${isMobile ? "bottom-24" : "bottom-16"}`}>
        <div className="flex flex-wrap items-center gap-2">
          <RouteIcon className="h-4 w-4 text-primary" />
          <strong className="mr-auto text-sm">Kreslení cesty · {Math.max(0, roadDraft.length - 1)} podúseků</strong>
          <Button size="icon" variant="ghost" aria-label="Vrátit poslední úsek" disabled={roadDraft.length <= 1} onClick={() => setRoadDraft(current => current.slice(0, -1))}><Undo2 className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" aria-label="Zrušit kreslení" onClick={() => setRoadDraft([])}><X className="h-4 w-4" /></Button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <select value={roadDraftLevel} onChange={event => setRoadDraftLevel(Number(event.target.value))} className="h-8 rounded border border-input bg-background px-2">
            {[1, 2].map(level => <option key={level} value={level}>{tileInfrastructureLevel(level)?.label}</option>)}
          </select>
          <span className="text-muted-foreground">{roadDraftSummary.gold} zlata · {roadDraftSummary.production} produkce · {roadDraftSummary.turns} kol{roadDraftSummary.bridges ? ` · ${roadDraftSummary.bridges} mostů` : ""}</span>
          <Button size="sm" className="ml-auto" disabled={!!roadDraftBlock || !!buildingAction} title={roadDraftBlock || undefined} onClick={() => void confirmRoadDraft()}>
            {buildingAction === "road-path" ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Check className="mr-1 h-3 w-3" />}Potvrdit
          </Button>
        </div>
        {roadDraftBlock && <p role="alert" className="mt-2 text-xs font-medium text-destructive">Nelze postavit: {roadDraftBlock}</p>}
        <p className="mt-1 text-[11px] text-muted-foreground">Stezka stačí ke zdrojům; dlážděnou cestu postavíš přímo, bez postupného vylepšování. Města a zdroje se napojí z vlastního nebo sousedního pole. Trasa se může vracet přes stejná pole a přes řeku se automaticky připočte most.</p>
      </div>, document.body)}
      {cityLayerCity && <div className="map-floating-control absolute left-4 top-16 z-30 flex items-center gap-3 px-2 py-2"><Button size="icon" variant="ghost" aria-label="Zpět na světovou mapu" onClick={leaveCityLayer}><ArrowLeft className="h-4 w-4"/></Button><div className="pr-3"><p className="text-[10px] uppercase text-primary">Městská vrstva</p><p className="font-display text-sm">{cityLayerCity.name} · {(cityCellsById.get(cityLayerCity.id) || []).length || 1} polí</p></div></div>}

      {selected && <MapDetailWindow
        title={selectedCity?.name || selected.biome_family.replace("_", " ")}
        eyebrow={`${selectedCity ? "Město" : "Pole"} · ${selectedCell?.a}, ${selectedCell?.b}`}
        description={`${selected.owner_player || "Neutrální území"} · ${selected.is_passable === false ? "Neprůchodné" : "Průchodné"}${selected.has_river ? " · Řeka" : ""}`}
        section={detailSection}
        onSectionChange={setDetailSection}
        isMobile={isMobile}
        onClose={() => { setSelected(null); setCityLayerCityId(null); onDetailOpenChange?.(false); }}
      >
        {detailSection === "territory" && selectedCell && <MacroTerritoryPanel key={`${selectedCell.a},${selectedCell.b}`} sessionId={sessionId} playerName={playerName} currentTurn={currentTurn}
          gridX={selectedCell.a} gridY={selectedCell.b} owner={selected.owner_player || null} provinceId={(selected as any).province_id || null}
          passable={selected.is_passable !== false} biome={selected.biome_family} ownedTiles={tiles.filter(t => t.owner_player === playerName).length}
          adjacentOwned={tiles.some(t => t.owner_player === playerName && Math.abs(tileCell(t).a - selectedCell.a) + Math.abs(tileCell(t).b - selectedCell.b) === 1)}
          hasCity={cityByCell.has(cellKey(selectedCell.a, selectedCell.b))}
          assignableProvinceIds={[...new Set(tiles.filter(t => t.owner_player === playerName && (t as any).province_id
            && Math.abs(tileCell(t).a - selectedCell.a) + Math.abs(tileCell(t).b - selectedCell.b) === 1)
            .map(t => String((t as any).province_id)))]}
          onChanged={load} onSurveyChange={setSelectedMacroSurvey} />}
        {detailSection === "overview" && <section className="border border-border/70 bg-muted/20 p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium">Obyvatelstvo pole</h3>
              <p className="mt-0.5 text-[10px] text-muted-foreground">Venkov mimo města · deterministický odhad Fáze B</p>
            </div>
            {selectedHexPopulation && <span className="text-[10px] text-muted-foreground">výpočet kola {selectedHexPopulation.last_resolved_turn}</span>}
          </div>
          {selectedHexPopulation ? <>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="border border-border/60 p-2"><p className="text-[9px] uppercase text-muted-foreground">Na venkově</p><p className="mt-1 font-mono text-sm font-semibold">{selectedHexPopulation.rural_population.toLocaleString("cs-CZ")}</p></div>
              <div className="border border-border/60 p-2"><p className="text-[9px] uppercase text-muted-foreground">Pole uživí</p><p className="mt-1 font-mono text-sm font-semibold">{selectedHexPopulation.carrying_capacity.toLocaleString("cs-CZ")}</p></div>
              <div className="border border-border/60 p-2"><p className="text-[9px] uppercase text-muted-foreground">Mobilní</p><p className="mt-1 font-mono text-sm font-semibold">{selectedHexPopulation.mobile_population.toLocaleString("cs-CZ")}</p></div>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden bg-muted"><div className="h-full bg-primary" style={{ width: `${Math.min(100, selectedHexPopulation.carrying_capacity > 0 ? selectedHexPopulation.rural_population / selectedHexPopulation.carrying_capacity * 100 : 0)}%` }} /></div>
            <p className="mt-1 text-[10px] text-muted-foreground">Obsazenost {selectedHexPopulation.carrying_capacity > 0 ? Math.round(selectedHexPopulation.rural_population / selectedHexPopulation.carrying_capacity * 100) : 0} %</p>
          </> : <p className="mt-3 text-xs text-muted-foreground">Pro toto pole zatím nebyla venkovská populace vypočtena.</p>}
          {selectedCity && <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2 text-xs"><span>Městská populace · {selectedCity.name}</span><span className="font-mono font-semibold">{selectedCity.population_total.toLocaleString("cs-CZ")}</span></div>}
          <p className="mt-2 text-[10px] text-muted-foreground">Venkovský odhad je zatím informativní a nesčítá se s kanonickou populací města.</p>
        </section>}

        {detailSection === "parcels" && <section className="border-y border-border/70 py-4">
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="text-sm">Podparcely pole ({TILE_PARCEL_COLS}×{TILE_PARCEL_ROWS})</h3>
            <span className="text-[10px] text-muted-foreground">{claimedSlots * POPULATION_PER_SLOT} míst k bydlení</span>
          </div>
          {parcelsLoading && <p className="text-xs text-muted-foreground">Načítám parcely…</p>}
          {!parcelsLoading && parcelsError && <div role="alert" className="space-y-2">
            <p className="text-xs text-destructive">{parcelsError}</p>
            <Button size="sm" variant="outline" onClick={() => {
              if (selectedCell) void loadTileParcels(selectedCell.a, selectedCell.b);
            }}>Zkusit znovu</Button>
          </div>}
          {!parcelsLoading && !parcelsError && !tileParcels.length && <p className="text-xs text-muted-foreground">Toto pole nemá vyměřené parcely.</p>}
          {!parcelsLoading && tileParcels.length > 0 && <>
            <div className="grid grid-cols-6 gap-[3px]">
              {tileParcels.map(parcel => {
                const cost = parcelClaimCost(Number(parcel.build_cost_multiplier || 1), claimedForCity);
                const mine = parcel.owner_player === playerName;
                const affordable = treasury.gold >= cost.gold && treasury.production >= cost.production;
                const canClaim = !!claimHost && parcel.buildable && parcel.status === "wild" && affordable;
                const actual = parcelActuals.get(parcel.id);
                const benefit = parcelBenefit(parcel, actual);
                return <button key={parcel.id} type="button" disabled={claimingParcel !== null}
                  aria-label={`Parcela ${parcel.parcel_index + 1}: ${benefit.label} ${benefit.detail}`}
                  onClick={() => { setSelectedParcelId(parcel.id); setSelectedNodeId(null); revealParcelDetail(); openStructureOnParcel(parcel.id); }}
                  title={`${parcel.region_name ? parcel.region_name + " · " : ""}${SUB_BIOME_LABEL[parcel.sub_biome] || parcel.sub_biome} · výška ${parcel.elevation} · ${benefit.label} ${benefit.detail} · ${parcel.claim_kind === "worked" ? "využívaná půda · jedna venkovská stavba" : `${parcel.capacity_slots} stavebních slotů`} · kupní cena ${cost.gold} zlata / ${cost.production} produkce${!affordable && parcel.status === "wild" && parcel.buildable ? " · nedostatek prostředků" : ""}`}
                  className={`aspect-square border px-0.5 py-1 text-center leading-none transition-colors ${selectedParcelId === parcel.id ? "ring-2 ring-primary ring-offset-1 ring-offset-background " : ""}${
                    parcel.status === "occupied" ? "border-primary/70 bg-primary/25"
                    : parcel.status === "claimed" && parcel.claim_kind === "worked" ? "border-emerald-500/70 bg-emerald-800/30"
                    : parcel.status === "claimed" ? (mine ? "border-primary/50 bg-primary/15" : "border-border bg-muted/40")
                    : !parcel.buildable ? "border-border/40 bg-muted/20 text-muted-foreground"
                    : canClaim ? "border-border bg-card hover:border-primary hover:bg-primary/10" : "border-border bg-card"}`}>
                  <span className="flex items-center justify-center gap-1 text-[9px] font-semibold">
                    {parcel.parcel_index + 1}{parcel.status === "occupied" ? " · ⌂" : parcel.claim_kind === "worked" ? " · ♧" : parcel.status === "claimed" ? " · ▣" : !parcel.buildable ? " · ▲" : ""}
                  </span>
                  <span className={`mt-1.5 block text-[10px] font-bold ${benefit.kind === "yield" ? "text-primary" : ""}`}>{benefit.label}</span>
                  <span className="mt-1 block text-[7px] text-muted-foreground">{benefit.kind === "yield" ? "výnos / tah" : "bydlení"}</span>
                </button>;
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {claimHost
                ? `Kliknutím parcelu pouze vybereš. O koupi nebo bezplatném využití rozhodneš v jejím detailu. ${claimHost.name}: stavební ${claimedForCity}, využívané ${workedForCity}, volných nároků ${Math.max(0, claimedForCity - workedForCity)}.`
                : foreignOwner
                  ? `Toto pole ovládá ${foreignOwner} — parcely tu vykupovat nelze.`
                  : selectedCity
                    ? `${selectedCity.name} patří ${selectedCity.owner_player} — cizí parcely vykupovat nelze.`
                    : "Parcely lze vykupovat jen z pole vašeho města nebo z pole hned vedle něj."}
            </p>

          </>}
        </section>}

        {detailSection === "territory" && <section className="mt-4 border border-primary/25 bg-primary/5 p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium">Cesty a infrastruktura</h3>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {selectedInfrastructure?.status === "building"
                  ? `${tileInfrastructureLevel(selectedInfrastructure.level)?.label || "Cesta"} ve výstavbě · ${selectedInfrastructure.progress} %`
                  : selectedInfrastructure?.level
                    ? `${tileInfrastructureLevel(selectedInfrastructure.level)?.label || "Cesta"} na tomto poli`
                    : "Z tohoto pole může začít nová trasa."}
              </p>
            </div>
          </div>
          <Button className="mt-3 w-full" disabled={!!buildingAction || parcelsLoading || !selectedParcel || !canBuildRoadHere}
            onPointerDown={event => event.stopPropagation()}
            onClick={event => { event.stopPropagation(); startRoadDraft(); }}>
            <RouteIcon className="mr-1.5 h-4 w-4" />Postavit cestu
          </Button>
          {!canBuildRoadHere && <p className="mt-2 text-[11px] text-muted-foreground">
            Začni na vlastním městě, subuzlu, vlastněném poli nebo na již dokončené cestě.
          </p>}
          {canBuildRoadHere && <p className="mt-2 text-[11px] text-muted-foreground">
             Po stisknutí kresli přes sousední podčtverce, zvol jednu ze tří úrovní a potvrď cenu. Trasa může zůstat i uvnitř tohoto pole.
          </p>}
        </section>}

        {detailSection === "overview" && selectedCity && selectedCity.owner_player === playerName && <MerchantPanel key={selectedCity.id+currentTurn} sessionId={sessionId} cityId={selectedCity.id} currentTurn={currentTurn} />}
        {detailSection === "overview" && selectedCity && <section className="mt-4 space-y-2 border border-border/70 p-3">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm">Výroba a pracovní síla · {selectedCity.name}</h3>
            <span className="text-[10px] text-muted-foreground">{labour.production.length}/{labour.slots} obsazeno</span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            {labour.housing} obytných čtvrtí · jedna uživí {PRODUCTION_PER_RESIDENTIAL} produkční
            {labour.free > 0 ? ` · volná pracovní síla ${labour.free}` : " · bez volné pracovní síly"}
          </p>
          {labour.production.length === 0
            ? <p className="text-xs text-muted-foreground">Žádná produkční čtvrť. Postav ji na vlastní parcele níže.</p>
            : <div className="space-y-1">{labour.production.map(district => (
              <div key={district.id} className="flex items-center gap-2 text-[11px]">
                <span className="flex-1 truncate">{district.name}{district.is_staffed ? "" : " · neobsazená"}</span>
                <span className="text-muted-foreground">+{district.basket_output}</span>
                <select className="h-6 rounded border border-input bg-background px-1 text-[10px]" value={district.basket_key || "staple_food"}
                  disabled={!!buildingAction || selectedCity.owner_player !== playerName}
                  onChange={event => void setDistrictProduction(district.id, event.target.value)}>
                  {DEMAND_BASKETS.map(basket => <option key={basket.key} value={basket.key}>{basket.label}</option>)}
                </select>
              </div>
            ))}</div>}
          <div className="border-t border-border/60 pt-2">
            <div className="flex items-baseline justify-between">
              <h4 className="text-xs">Subuzly v okolí</h4>
              <span className="text-[10px] text-muted-foreground">{citySubnodes.list.length}</span>
            </div>
            {citySubnodes.list.length === 0
              ? <p className="text-[11px] text-muted-foreground">Žádné subuzly. Postav dvůr, dílnu nebo překladiště na podčtverci.</p>
              : <>
                <div className="space-y-1">{citySubnodes.list.map(node => (
                  <button key={node.id} type="button" className="flex w-full items-center gap-2 text-left text-[11px]" onClick={() => setSelectedNodeId(node.id)}>
                    <span className="flex-1 truncate">{node.name}</span>
                    <span className="text-muted-foreground">P {Number(node.production_output || 0)} · Z {Number(node.wealth_output || 0)} · F {Number(node.food_value || 0)}</span>
                  </button>
                ))}</div>
                <p className="mt-1 text-[10px] text-muted-foreground">Celkem: produkce {citySubnodes.production} · potraviny {citySubnodes.food} — přepočítá se při dalším tahu.</p>
              </>}
          </div>
          {selectedCity.owner_player !== playerName && <p className="text-[10px] text-muted-foreground">Cizí město — výrobu tu nastavit nelze.</p>}
        </section>}

        {detailSection === "parcels" && selectedParcel && <section id="map-selected-parcel" className="mt-4 scroll-mt-2 space-y-3 border border-primary/25 bg-primary/5 p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase text-primary">Parcela {selectedParcel.parcel_index + 1}</p>
              <h3 className="text-sm">{selectedParcel.region_name || SUB_BIOME_LABEL[selectedParcel.sub_biome] || selectedParcel.sub_biome}</h3>
              {selectedParcel.region_name && <p className="text-[11px] text-muted-foreground">{SUB_BIOME_LABEL[selectedParcel.sub_biome] || selectedParcel.sub_biome}</p>}
              <p className="text-[11px] text-muted-foreground">{selectedParcel.claim_kind === "worked" ? "Využívané hospodářské území" : selectedParcel.status === "wild" ? "Volná půda" : "Stavební parcela"}</p>
            </div>
            <span className="text-xs text-muted-foreground">{selectedParcel.claim_kind === "worked" ? `${selectedParcelUsed}/1 venkovská stavba` : `${selectedParcelUsed}/${selectedParcel.capacity_slots} slotů`}</span>
          </div>
          {(() => {
            const potential = parcelPotential(selectedParcel as any, tiles as any, currentTurn);
            return <div className="text-[11px] text-muted-foreground">
              <b className="text-foreground">Přírodní potenciál dílku:</b>{" "}
              {potential.length ? potential.map(p => `${p.recipe} ${p.capacity.toFixed(2)}/tah · ${p.jobs} prac.`).join(" · ") : "žádný sběr ani těžba"}
              <br /><span>Vlastník: {selectedParcel.owner_player || "nikdo"} · stav {selectedParcel.status} · využití {selectedParcel.land_use || "—"}</span>
            </div>;
          })()}
          {(() => {
            const actual = parcelActuals.get(selectedParcel.id);
            const why = parcelZeroReason(selectedParcel as any, actual, !!mgmt?.report);
            const zeroed = why && (!selectedParcel.city_id || selectedParcel.status !== "claimed");
            return <div className="text-[11px]" data-testid="parcel-actual">
              <b>Skutečný výnos{mgmt?.reportTurn ? ` (uzavřený tah ${mgmt.reportTurn})` : ""}:</b>{" "}
              {!zeroed && actual?.length ? actual.map(a => <span key={a.producer} className="block">{a.recipe} → {a.good}: {a.realized.toFixed(3)}/tah · {a.employed.toFixed(1)}/{a.jobs ?? "—"} prac.{a.reservoir != null ? ` · zbývá ${Number(a.reservoir).toFixed(2)}` : ""}{a.reason ? ` · ${a.reason}` : ""}</span>) : "0"}
              {why && <span className="block text-muted-foreground">Proč 0: {why}</span>}
            </div>;
          })()}
          {(() => {
            const cellParcels = tileParcels.filter(p => p.grid_x === selectedParcel.grid_x && p.grid_y === selectedParcel.grid_y);
            const m = macroSummary(cellParcels as any, parcelActuals, p => parcelPotential(p as any, tiles as any, currentTurn).reduce((a, x) => a + x.capacity, 0));
            return <p className="text-[10px] text-muted-foreground">Čtverec: vlastněno {m.ownedCount} dílků, skutečně vybráno {m.ownedRealized.toFixed(3)}/tah · nevlastněno {m.unclaimedCount}, jen potenciál {m.unclaimedPotential.toFixed(2)}/tah</p>;
          })()}
          {(selectedParcelContents.length > 0 || selectedParcelNodes.length > 0) && <div className="space-y-1 text-xs">
            {selectedParcelContents.filter(item => item.entity_type !== "node").map(item => {
              const structure = constructionById.get(item.entity_id);
              const inspectable = item.entity_type === "building" || item.entity_type === "district";
              return <Button key={item.id} type="button" variant="ghost" size="sm" disabled={!inspectable}
                className="h-auto w-full justify-between rounded-none border-b border-border/50 px-0 py-1 text-left"
                onClick={() => inspectable && setBuildingTarget({ type: item.entity_type as "building" | "district", id: item.entity_id })}>
                <span className="flex-1 truncate">{structure?.name || (item.entity_type === "district" ? "Čtvrť" : "Budova")}</span>
                <span className="text-[10px] text-muted-foreground">{structure && structure.status !== "completed" ? "staví se · " : ""}{inspectable ? "detail →" : `${item.slots_used} slot`}</span>
              </Button>;
            })}
            {selectedParcelNodes.map(node => <Button key={node.id} type="button" variant="ghost" size="sm" className="h-auto w-full justify-between rounded-none border-b border-border/50 px-0 py-1 text-left" onClick={() => setSelectedNodeId(node.id)}><span>{node.name}</span><span className="text-muted-foreground">subuzel</span></Button>)}
          </div>}
          {selectedNode && selectedParcelNodes.some(node => node.id === selectedNode.id) && <div className="border-l-2 border-primary bg-background/60 p-2 text-xs">
            <p className="font-medium">{selectedNode.name}</p>
            <p className="mt-1 text-muted-foreground">{selectedNode.node_subtype || selectedNode.node_type} · správce {selectedNode.controlled_by || "nezávislý"}</p>
            <div className="mt-2 flex gap-3"><span>Produkce {selectedNode.production_output}</span><span>Bohatství {selectedNode.wealth_output}</span><span>Potraviny {selectedNode.food_value}</span></div>
          </div>}
          {selectedCell && selectedParcel.id && <RuralVillageMapPanel
            key={selectedParcel.id}
            settlement={cellSettlements.get(`${selectedParcel.grid_x},${selectedParcel.grid_y}`) ?? null}
            reportTurn={mgmt?.reportTurn ?? null}
            sessionId={sessionId}
            currentTurn={currentTurn}
            playerName={playerName}
            parcel={{
              id: selectedParcel.id,
              grid_x: selectedParcel.grid_x,
              grid_y: selectedParcel.grid_y,
              city_id: selectedParcel.city_id ?? null,
              owner_player: selectedParcel.owner_player ?? null,
              claim_kind: selectedParcel.claim_kind ?? null,
            }}
            onChanged={() => void load()}
          />}
          {selectedCell && <MicroResourcePanel sessionId={sessionId} currentTurn={currentTurn} playerName={playerName}
            gridX={selectedCell.a} gridY={selectedCell.b} parcelIndex={selectedParcel.parcel_index}
            subBiome={selectedParcel.sub_biome ?? null} macroBiome={selected?.biome_family ?? null} onSurveyed={() => void load()} />}
          {selectedCell && selectedParcel.id && selectedParcel.claim_kind === "worked" && <FarmFieldPanel sessionId={sessionId} currentTurn={currentTurn} playerName={playerName}
            parcel={{ id: selectedParcel.id, grid_x: selectedCell.a, grid_y: selectedCell.b, parcel_index: selectedParcel.parcel_index, sub_biome: selectedParcel.sub_biome ?? null,
              city_id: selectedParcel.city_id ?? null, owner_player: (selectedParcel as any).owner_player ?? null, claim_kind: selectedParcel.claim_kind }}
            macroBiome={selected?.biome_family ?? null} onChanged={() => void load()} />}
          {selectedCell && selectedParcel.id && selectedParcel.claim_kind === "worked" && <FoodSpecializationPanel sessionId={sessionId} currentTurn={currentTurn} playerName={playerName}
            parcelId={selectedParcel.id} microX={selectedCell.a * 6 + (selectedParcel.parcel_index % 6)} microY={selectedCell.b * 6 + Math.floor(selectedParcel.parcel_index / 6)} onChanged={() => void load()} />}
          {selectedCell && selectedParcel.id && selectedParcel.claim_kind === "worked" && <CropPlantPanel sessionId={sessionId} currentTurn={currentTurn} playerName={playerName}
            parcel={{ id: selectedParcel.id, micro_x: selectedCell.a * 6 + (selectedParcel.parcel_index % 6), micro_y: selectedCell.b * 6 + Math.floor(selectedParcel.parcel_index / 6),
              sub_biome: selectedParcel.sub_biome ?? null, owner_player: (selectedParcel as any).owner_player ?? null, claim_kind: selectedParcel.claim_kind }}
            onChanged={() => void load()} />}
          {parcelBlock && <p className="border border-amber-500/40 bg-amber-500/10 p-2 text-[11px] text-amber-200">{parcelBlock}</p>}
          {!!claimHost && selectedParcel.buildable &&
            (selectedParcel.status === "wild" || (selectedParcel.claim_kind === "worked" && selectedParcel.city_id === claimHost.id)) &&
            <div className="space-y-2">
              <Button size="sm" className="w-full" disabled={claimingParcel !== null || !!buildingAction} onClick={() => void claimParcel(selectedParcel)}>
                {claimingParcel !== null ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : null}
                {selectedParcel.claim_kind === "worked" ? "Převést na stavební parcelu" : "Koupit stavební parcelu"} · {parcelClaimCost(Number(selectedParcel.build_cost_multiplier || 1), claimedForCity).gold} zlata / {parcelClaimCost(Number(selectedParcel.build_cost_multiplier || 1), claimedForCity).production} produkce
              </Button>
              {selectedParcel.status === "wild" && <Button size="sm" variant="outline" className="w-full"
                disabled={claimingParcel !== null || !!buildingAction || claimedForCity <= workedForCity}
                onClick={() => void workParcel(selectedParcel)}>
                Využívat bez koupě · zbývá {Math.max(0, claimedForCity - workedForCity)} nároků
              </Button>}
              <p className="text-[10px] text-muted-foreground">Využívaná parcela umožňuje jednu venkovskou farmu, důl, lom nebo tábor; městské zpracování na ni nepatří. Každá koupená stavební parcela odemkne právě jeden takový nárok.</p>
            </div>}
          {selectedParcel.claim_kind === "worked" && selectedParcel.city_id && (() => {
            const city = cityById.get(selectedParcel.city_id!); if (!city) return null;
            const cc = entityCell(city as any);
            const segs = roadSegments as any[];
            const t = parcelTransport(`${selectedParcel.grid_x},${selectedParcel.grid_y}`, `${cc.a},${cc.b}`,
              segs.filter(r => r.status === "completed").map(r => ({ from: `${r.from_x},${r.from_y}`, to: `${r.to_x},${r.to_y}`, owner: r.owner_player })), city.owner_player);
            const pending = segs.some(r => r.status !== "completed" && [`${r.from_x},${r.from_y}`, `${r.to_x},${r.to_y}`].includes(`${selectedParcel.grid_x},${selectedParcel.grid_y}`));
            const label = t.mode === "local" ? "na městském poli — 100 %" : t.mode === "road" ? "hotová cesta do města — 100 %" : t.mode === "footpath" ? "pěšina k sousednímu městu — 25 %" : "bez cesty — do města se nedoveze nic (0 %)";
            const potential = parcelPotential(selectedParcel as any, tiles as any, currentTurn).reduce((a, x) => a + x.capacity, 0);
            return <div className="space-y-1 border border-border/60 p-2 text-[11px]" data-testid="parcel-transport">
              <p><b>Doprava do {city.name}:</b> {label}{pending ? " · cesta se staví" : ""}</p>
              <p className="text-muted-foreground">Přírodní potenciál {potential.toFixed(2)}/tah → doveditelné nejvýš {(potential * t.factor).toFixed(2)}/tah. Skutečnost ukazuje „Skutečný výnos“ po uzavřeném tahu.</p>
              {t.factor < 1 && selectedParcel.owner_player === playerName && <Button size="sm" variant="outline" className="w-full" disabled={!canBuildRoadHere || parcelsLoading}
                onClick={startRoadDraft}>Připojit k městu cestou</Button>}
              {t.factor < 1 && <p className="text-[10px] text-muted-foreground">Vyznač trasu k městu nebo hotové cestě; přes vodu je potřeba most. Platí se až po potvrzení trasy.</p>}
            </div>;
          })()}
          {selectedParcel.claim_kind === "worked" && selectedParcel.city_id && (() => {
            const did = districtMembers.get(selectedParcel.id); const own = selectedParcel.owner_player === playerName;
            const current = did ? territoryDistricts.find(d => d.id === did) : undefined;
            const run = async (commandType: string, payload: Record<string, unknown>, ok: string) => {
              setDistrictBusy(true);
              const r = await dispatchCommand({ sessionId, turnNumber: currentTurn, actor: { name: playerName }, commandType, commandPayload: payload });
              setDistrictBusy(false);
              if (!r.ok) { toast.error(r.error || "Akce se nezdařila"); return; }
              toast.success(ok); setDistrictDraft(d => ({ ...d, name: "" })); await loadTerritoryNames();
            };
            const cityDistricts = territoryDistricts.filter(d => d.city_id === selectedParcel.city_id && d.owner_player === playerName);
            const KIND: Record<string, string> = { forest: "les", meadow: "louka", mine: "doly", desert: "poušť", other: "jiné" };
            if (current) return <div className="space-y-1 border border-border/60 p-2 text-[11px]">
              <p><b>Distrikt:</b> {current.name} · {KIND[current.kind] || current.kind} · {[...districtMembers.values()].filter(v => v === current.id).length} dílků</p>
              {own && <div className="flex gap-1"><Input className="h-7 text-xs" value={districtDraft.name} maxLength={48} placeholder="Nový název distriktu" onChange={e => setDistrictDraft(d => ({ ...d, name: e.target.value }))} />
                <Button size="sm" variant="secondary" disabled={districtBusy || districtDraft.name.trim().length < 2} onClick={() => void run("RENAME_TERRITORY_DISTRICT", { districtId: current.id, name: districtDraft.name.trim() }, "Distrikt přejmenován")}>Přejmenovat</Button></div>}
            </div>;
            if (!own) return null;
            return <div className="space-y-1 border border-border/60 p-2 text-[11px]">
              <p><b>Distrikt</b> — pojmenovaná oblast souvislých využívaných dílků (bez bonusů).</p>
              {cityDistricts.map(d => <Button key={d.id} size="sm" variant="outline" className="w-full justify-start" disabled={districtBusy}
                onClick={() => void run("ADD_TO_TERRITORY_DISTRICT", { districtId: d.id, parcelId: selectedParcel.id }, `Dílek přidán do ${d.name}`)}>Přidat do „{d.name}“</Button>)}
              <div className="flex gap-1">
                <Input className="h-7 text-xs" value={districtDraft.name} maxLength={48} placeholder="Např. Temný háj" onChange={e => setDistrictDraft(d => ({ ...d, name: e.target.value }))} />
                <select className="border border-border bg-background px-1 text-xs" value={districtDraft.kind} onChange={e => setDistrictDraft(d => ({ ...d, kind: e.target.value }))}>
                  {Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                <Button size="sm" disabled={districtBusy || districtDraft.name.trim().length < 2} onClick={() => void run("CREATE_TERRITORY_DISTRICT", { parcelId: selectedParcel.id, name: districtDraft.name.trim(), kind: districtDraft.kind }, "Distrikt vytvořen")}>Vytvořit distrikt</Button>
              </div>
            </div>;
          })()}
          {selectedParcel.owner_player === playerName && selectedParcel.city_id && selectedParcel.status !== "wild" &&
            <div className="flex gap-2">
              <Input value={regionDraft} maxLength={48} placeholder="Např. Temný háj" aria-label="Název parcely"
                onChange={event => setRegionDraft(event.target.value)} />
              <Button size="sm" variant="secondary" disabled={claimingParcel !== null || !regionDraft.trim()}
                onClick={() => void renameParcel(selectedParcel)}>Pojmenovat</Button>
            </div>}

          <BuildCatalogPanel
            templates={buildingTemplates as any}
            busyKey={buildingAction?.startsWith("building-") ? `building:${buildingAction.slice(9)}`
              : buildingAction?.startsWith("district-") ? `district:${buildingAction.slice(9)}`
              : buildingAction?.startsWith("node-") ? `subnode:${buildingAction.slice(5)}`
              : buildingAction}

            parcelBlock={parcelBlock}
            ownCity={!!parcelBuildCity && parcelBuildCity.owner_player === playerName}
            cityName={parcelBuildCity?.name}
            freeDistrictSlots={labour.free}
            allowProductionDistricts={availableDistrictBlueprints(parcelEconomyVersion).some(d => d.district_type === "production")}
            hasWater={!!selected?.has_river || !!selected?.coastal}
            treasury={{ gold: treasury.gold, production: treasury.production }}
            subnodeBlockReason={key => subnodeBlockReason({ key } as SubnodeOption)}
            siteBlockReason={(item,resourceRecipe) => {
              const selectedRecipeKeys=resourceRecipe?[resourceRecipe]:item.recipes.map(recipe => recipe.key);
              const rural = item.kind === "building" && templateSiteRole(selectedRecipeKeys) === "rural";
              if (selectedParcel?.claim_kind === "worked" && !rural) return "Na využívané půdě lze stavět jen farmy, doly, lomy, tábory a rybářství — zpracování patří do města";
              if (selectedParcel?.claim_kind !== "worked" && rural) return "Těžební stavba patří na využívanou parcelu za městem — vyber ji nebo ji zdarma zaber";
              if (rural) return microSiteReason(selectedRecipeKeys, selectedParcel?.sub_biome, selected?.biome_family, selectedMicroFindings)
                ?? depositSurveyReason(selectedRecipeKeys, selectedMacroSurvey);
              return null;
            }}
            terrainBlockReason={(item,resourceRecipe) => terrainReason(resourceRecipe?[resourceRecipe]:item.recipes.map(recipe => recipe.key), selectedParcel?.sub_biome)}
            basketOptions={districtKey => {
              const blueprint = availableDistrictBlueprints(parcelEconomyVersion).find(d => d.key === districtKey);
              const choices = blueprint?.baskets?.length ? blueprint.baskets : DEMAND_BASKETS.map(b => b.key);
              return choices.map(key => ({ key, label: DEMAND_BASKETS.find(b => b.key === key)?.label || key }));
            }}
            spriteFor={item => item.kind === "subnode"
              ? (NODE_SPRITE[item.refId] || spriteHamlet)
              : item.kind === "district"
                ? (item.category === "housing" ? buildResidential : (DISTRICT_SPRITE[item.refId] || buildInfrastructure))
                : buildSprite(item.name, item.category)}
            onBuild={(item, basketKey, resourceRecipe) => {
              if (item.kind === "building") {
                const template = buildingTemplates.find(t => t.id === item.refId);
                if (template) void buildOnParcel(template,resourceRecipe);
              } else if (item.kind === "district") {
                const blueprint = availableDistrictBlueprints(parcelEconomyVersion).find(d => d.key === item.refId);
                if (blueprint) void buildDistrict(blueprint, blueprint.district_type === "production" ? basketKey : undefined);

              } else {
                void buildSubnode(item.refId, item.name);
              }
            }}
          />


            {!selectedCity && !foreignOwner && <div className="rounded border border-border/60 p-2">
              <p className="text-xs font-medium">Založit osadu na této parcele</p>
              {CITY_ALLOWED_BIOMES.includes(selected.biome_family) && selected.is_passable !== false ? <>
                <div className="mt-2 flex gap-2">
                  <Input value={newCityName} onChange={event => setNewCityName(event.target.value)} placeholder="Název osady" className="h-8 text-xs" />
                  <Button size="sm" disabled={!!buildingAction || !newCityName.trim()} onClick={() => void foundCityHere()}>
                    {buildingAction === "found-city" ? <Loader2 className="h-4 w-4 animate-spin" /> : <img src={spriteHamlet} alt="" className="h-5 w-5 object-contain" />}
                    <span className="ml-1">Založit</span>
                  </Button>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">Osada vznikne na parcele {selectedParcel.parcel_index + 1}.</p>
              </> : <p className="mt-1 text-[11px] text-muted-foreground">Zde osadu založit nelze — vhodné jsou pláně, kopce, les a bažiny na průchodném poli.</p>}
            </div>}

            {canBuildRoadHere && <div className="rounded border border-border/60 p-2">
              <div className="flex items-center justify-between gap-2">
                <div><p className="text-xs font-medium">Cesta přes parcelu</p><p className="text-[11px] text-muted-foreground">Nakreslí skutečnou dopravní trasu</p></div>
                <Button size="sm" disabled={!!buildingAction || parcelsLoading} onClick={startRoadDraft}><RouteIcon className="mr-1 h-3 w-3"/>Kreslit</Button>
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">Cesta jen prochází podčtverci — nezabírá stavební slot, parcely pod ní zůstávají volné.</p>
            </div>}


        </section>}

        {detailSection === "parcels" && !selectedParcel && <section className="mt-4 border border-border p-3 text-[11px] text-muted-foreground">
          Klikni na podčtverec v mřížce výše — všechny akce (vykoupení, čtvrti, budovy, subuzly, cesty i založení osady) se otevřou pro vybranou parcelu.
        </section>}



        {detailSection === "overview" && selectedCity && <div className="mt-4 space-y-4">
          <div className="flex items-start justify-between gap-3 border-y border-border/70 py-4">
            <div><p className="font-display text-lg">{selectedCity.name}</p><p className="text-xs text-muted-foreground">{selectedCity.settlement_level} · úroveň {selectedCity.development_level}</p></div>
            <Button size="sm" variant="outline" onClick={() => onCityClick?.(selectedCity.id)}>Otevřít město <ArrowUpRight className="ml-1 h-3.5 w-3.5"/></Button>
          </div>
          <CityEconomyBrief sessionId={sessionId} playerName={playerName} currentTurn={currentTurn}
            cityId={selectedCity.id} nameOf={id => cityById.get(id)?.name || ""}
            freeParcels={Math.max(0, cityHeldParcels.length - occupiedParcels)} treasury={treasury}/>
        </div>}

        {detailSection === "growth" && <section className="border border-primary/25 bg-primary/5 p-4">
          <div className="flex items-start justify-between gap-3">
            <div><h3 className="text-base">Rozrůstání města</h3><p className="mt-1 text-xs text-muted-foreground">Kapacita, zastavěnost a další výstavba odděleně od hospodářství.</p></div>
            {(selectedCity || expansionCity) && <Button size="sm" variant="outline" onClick={() => setDetailSection("parcels")}>Vybrat parcelu</Button>}
          </div>
          {selectedCity ? <>
            <div className="mb-2 mt-5 flex justify-between text-xs"><span>Zaplnění města</span><strong>{growthPressure} %</strong></div>
            <Progress value={growthPressure} className="h-2"/>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="border border-border/60 bg-background/50 p-3"><strong className="block text-base text-foreground">{selectedCity.population_total.toLocaleString("cs-CZ")}</strong><span className="text-muted-foreground">obyvatel</span></div>
              <div className="border border-border/60 bg-background/50 p-3"><strong className="block text-base text-foreground">{occupiedParcels}/{cityHeldParcels.length}</strong><span className="text-muted-foreground">zastavěných parcel</span></div>
              <div className="border border-border/60 bg-background/50 p-3"><strong className="block text-base text-foreground">{netGrowth >= 0 ? "+" : ""}{netGrowth}</strong><span className="text-muted-foreground">růst / kolo</span></div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Drží {cityHeldParcels.length} podparcel na {(cityCellsById.get(selectedCity.id) || []).length || 1} polích · kapacita {cityCapacity.toLocaleString("cs-CZ")} obyvatel · volno {Math.max(0, cityCapacity - selectedCity.population_total).toLocaleString("cs-CZ")}.</p>
            <div className="mt-4 border-t border-border/60 pt-3 text-xs text-muted-foreground">Stavební parcela přidá bydlení podle počtu slotů. Využívaná půda přidává výnos, nikoli městské bydlení.</div>
          </> : expansionCity ? <div className="mt-4">
            <h4 className="text-sm">Rozšířit {expansionCity.name}</h4>
            <p className="mt-2 text-xs text-muted-foreground">Město tlačí na hranice z {growthPressure} %. V sekci Parcely vykupuj jednotlivé podčtverce — každý ukazuje přínos pro bydlení nebo skutečný výnos.</p>
          </div> : <p className="mt-4 text-xs text-muted-foreground">Na tomto poli není město ani možný směr rozšíření. Parcely lze vykupovat z pole vašeho města nebo z pole hned vedle něj.</p>}
        </section>}
      </MapDetailWindow>}

      {selectedArmy && <aside aria-label="Ovládání armády" className={`map-tile-detail absolute z-40 overflow-y-auto overscroll-contain border-primary/20 bg-background/95 shadow-2xl backdrop-blur-xl ${isMobile ? `inset-x-0 bottom-0 rounded-t-2xl border-t p-3 ${armyPanelCollapsed ? "max-h-[96px]" : fieldBattle || battlePicking || siegeView || armyMoveMode ? "max-h-[45%]" : "max-h-[64vh]"}` : "bottom-0 right-0 top-0 w-[380px] border-l p-5"}`}>
        <div className={isMobile ? "sticky -top-3 z-10 -mx-3 -mt-3 bg-background/95 p-3" : ""}>
        <Button size="icon" variant="ghost" className="absolute right-3 top-3" aria-label="Zavřít detail armády" onClick={() => { setSelectedArmyId(null); onDetailOpenChange?.(false); }}><X className="h-4 w-4"/></Button>
        {isMobile && <Button variant="ghost" className="min-h-11 w-[calc(100%-44px)] justify-between gap-2 px-1 text-left" aria-expanded={!armyPanelCollapsed} aria-controls="army-panel-content"
          onClick={() => setArmyPanelCollapsed(v => !v)}>
          <span className="min-w-0 truncate">{fieldBattle ? `Bitva · ${fieldBattle.selectedKeys.length} vybraných` : selectedArmy.name}</span>
          <span className="shrink-0 text-xs">{armyPanelCollapsed ? "Otevřít ovládání" : "Uvolnit mapu"}</span>
        </Button>}
        </div>
        <div id="army-panel-content" hidden={isMobile && armyPanelCollapsed}>
        <div hidden={isMobile && !!(fieldBattle || siegeView)}>
        <div className="pr-10">
          <p className="text-[10px] font-semibold uppercase text-primary">Armáda</p>
          <h2 className="mt-1 font-display text-xl">{selectedArmy.name}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{selectedArmy.player_name} · {selectedArmy.formation_type} · {selectedArmy.stance}</p>
        </div>
        <section className="mt-5 border-y border-border/70 py-4">
          <div className="mb-2 flex justify-between text-xs"><span>Morálka</span><strong>{selectedArmy.morale} %</strong></div>
          <Progress value={Math.max(0, Math.min(100, selectedArmy.morale))} className="h-2"/>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
            <div><strong className="block text-foreground">{selectedArmy.soldiers.toLocaleString("cs-CZ")}</strong><span className="text-muted-foreground">vojáků</span></div>
            <div><strong className="block text-foreground">{selectedArmy.unit_count}</strong><span className="text-muted-foreground">jednotek</span></div>
            <div><strong className="block text-foreground">{Math.round(selectedArmy.power)}</strong><span className="text-muted-foreground">síla</span></div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Pole {entityCell(selectedArmy).a}, {entityCell(selectedArmy).b} · tábor na sub-čtverci {(selectedArmy.parcel_index ?? fallbackArmyParcel(selectedArmy.id)) + 1} ({armyParcelFootprint(selectedArmyStack.reduce((sum, army) => sum + army.soldiers, 0) || selectedArmy.soldiers)} sub-čtverců) · {selectedArmy.assignment} · {selectedArmy.moved_this_turn ? "v tomto kole se pohnula" : "toto kolo stojí"}</p>
        </section>
        <div className="mt-4 flex items-center gap-2">
          <Shield className="h-4 w-4 text-primary"/>
          <Flag className="h-4 w-4 text-primary"/>
          <span className="text-xs text-muted-foreground">Pohyb: až {MOVE_BUDGET / 10} bodů za kolo — silnice 1 (až 30 políček), rovina 3 (10 políček), les a kopce 4, hory a bažiny 6; voda a řeka bez mostu neprůchodné.</span>
        </div>
        {(selectedArmy.player_name === playerName || (selectedArmy as any).controller_player === playerName) && <div className="mt-4">
          <p className="mb-1.5 text-xs font-semibold">Bojová formace</p>
          <div className="grid grid-cols-4 gap-1">
            {FB_FORMATIONS.map(key => (
              <Button key={key} size="sm" variant={fbNormalizeFormation(selectedArmy.battle_formation) === key ? "default" : "outline"} className="h-8 px-1 text-[11px]" title={FB_FORMATION_INFO[key].text}
                disabled={formationSaving} onClick={() => void setBattleFormation(key)}>{FB_FORMATION_INFO[key].label}</Button>))}
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">{FB_FORMATION_INFO[fbNormalizeFormation(selectedArmy.battle_formation)].text}. Oddíly, které formaci neumí, bojují v linii. Formace se při startu bitvy zafixuje.</p>
        </div>}
        {(selectedArmy.player_name === playerName || (selectedArmy as any).controller_player === playerName) && <div className="mt-3 space-y-2">
          {selectedArmy.moved_this_turn
            ? <p className="text-xs text-muted-foreground">Armáda se v tomto kole už pohnula.</p>
            : !armyMoveMode
              ? <Button size="sm" className="w-full" onClick={() => { setArmyMoveMode(true); clearArmyWaypoints(); }}>Přesunout armádu</Button>
              : <div className="space-y-2 border border-primary/30 p-2 text-xs">
                  <p>{armyMovePlan ? `Trasa: ${armyMovePlan.path.length - 1} políček · ${(armyMovePlan.spent / 10).toLocaleString("cs-CZ")} / ${MOVE_BUDGET / 10} bodů${armyMovePlan.reachedTarget ? "" : " · cíl je dál, armáda dojde jen sem"}` : "Klikáním přidáváš mezibody trasy (např. podél silnice), poslední je cíl. Pravým tlačítkem odebereš poslední bod."}</p>
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1" disabled={!armyMovePlan || armyMovePlan.path.length < 2 || armyMoving} onClick={() => void confirmArmyMove()}>{armyMoving ? "Přesouvám…" : "Potvrdit pohyb"}</Button>
                    <Button size="sm" variant="outline" onClick={() => { setArmyMoveMode(false); clearArmyWaypoints(); }}>Zrušit</Button>
                  </div>
                </div>}
        </div>}
        </div>
        {(selectedArmy.player_name === playerName || (selectedArmy as any).controller_player === playerName) &&
          <SiegePanel sessionId={sessionId} currentTurn={currentTurn} playerName={playerName} army={selectedArmy} cities={cities} armies={armies}
            selectedUnitKey={siegeUnitKey} onSelectUnit={setSiegeUnitKey} onSiegeChange={setSiegeView} mapOrder={siegeMapOrder} />}
        {(selectedArmy.player_name === playerName || (selectedArmy as any).controller_player === playerName) &&
          <FieldBattlePanel key={selectedArmy.id} sessionId={sessionId} currentTurn={currentTurn} playerName={playerName} army={selectedArmy} armies={armies}
            picked={battlePicked} picking={battlePicking} onPicking={onBattlePicking} onBattlefield={setFieldBattle} mapClick={fieldBattleClick}
            onMapInteraction={isMobile ? collapseArmyPanelForMap : undefined} />}
        {selectedArmyStack.length > 1 && <div className="mt-4">
          <h3 className="text-sm">Na stejném poli ({selectedArmyStack.length})</h3>
          <div className="mt-2 space-y-1">
            {selectedArmyStack.map(army => (
              <button key={army.id} type="button" onClick={() => setSelectedArmyId(army.id)}
                className={`flex w-full items-center justify-between border px-2 py-1.5 text-left text-xs transition-colors ${army.id === selectedArmyId ? "border-primary/60 bg-primary/10" : "border-border hover:border-primary/40"}`}>
                <span className="truncate">{army.name}</span>
                <span className="text-muted-foreground">{army.soldiers.toLocaleString("cs-CZ")} · {army.morale} %</span>
              </button>
            ))}
          </div>
        </div>}
        </div>
      </aside>}
      <BuildingDetailSheet sessionId={sessionId} currentTurn={currentTurn} playerName={playerName}
        isOwner={selectedCity ? selectedCity.owner_player === playerName : true}
        treasury={treasury} target={buildingTarget}
        onClose={() => setBuildingTarget(null)}
        onChanged={() => { void load(); if (selectedCell) void loadTileParcels(selectedCell.a, selectedCell.b); }} />
      <TradeCorridorSheet corridor={openCorridor} flows={flowRows}
        cityName={id => cities.find(city => city.id === id)?.name || "mimo říši"}
        onClose={() => setOpenCorridor(null)} />
      {!tiles.length &&  <div className="absolute inset-0 grid place-items-center text-center"><div className="map-floating-control p-6"><Castle className="mx-auto mb-2 h-7 w-7 text-primary"/><p className="font-display text-primary">Mapa zatím nemá žádná pole.</p></div></div>}
    </div>
  );
}
