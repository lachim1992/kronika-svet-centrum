// MarketsHub — unifies Trhy + Supply Chain + Trade systems under one root tab
// with nested sub-tabs. No business logic, only orchestration.

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SupplyChainPanel from "@/components/SupplyChainPanel";
import MarketPerformancePanel from "./MarketPerformancePanel";
import DemandFulfillmentPanel from "./DemandFulfillmentPanel";
import MarketSharePanel from "./MarketSharePanel";
import NeutralNodeContributionPanel from "./NeutralNodeContributionPanel";
import TradeSystemsSubTab from "./TradeSystemsSubTab";
import StrategicResourcesDetail from "./StrategicResourcesDetail";
import GoodsProductionManager from "./GoodsProductionManager";

interface Props {
  sessionId: string;
  currentPlayerName: string;
  currentTurn: number;
  cities: any[];
  realm: any;
  onRefetch?: () => void;
  onTabChange?: (tab: string) => void;
}

const subTrigger =
  "text-[11px] font-display rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-sm whitespace-nowrap px-2.5";

const MarketsHub = ({
  sessionId,
  currentPlayerName,
  currentTurn,
  cities,
  realm,
  onTabChange,
}: Props) => {

  return (
    <Tabs defaultValue="production" className="space-y-4">
        <TabsList className="flex flex-wrap w-full h-auto bg-muted/20 rounded-xl p-1 gap-1">
          <TabsTrigger value="production" className={subTrigger}>
            Výroba zboží
          </TabsTrigger>
          <TabsTrigger value="performance" className={subTrigger}>
            Výkon
          </TabsTrigger>
          <TabsTrigger value="demand" className={subTrigger}>
            Pokrytí poptávky
          </TabsTrigger>
          <TabsTrigger value="share" className={subTrigger}>
            Tržní podíl
          </TabsTrigger>
          <TabsTrigger value="supply" className={subTrigger}>
            Dodavatelské řetězce
          </TabsTrigger>
          <TabsTrigger value="systems" className={subTrigger}>
            Síťová bilance košů
          </TabsTrigger>
        </TabsList>


      <TabsContent value="production" className="space-y-4 animate-fade-in">
        <GoodsProductionManager
          sessionId={sessionId}
          currentPlayerName={currentPlayerName}
          currentTurn={currentTurn}
          cities={cities}
          onTabChange={onTabChange}
        />
      </TabsContent>

      <TabsContent value="performance" className="space-y-4 animate-fade-in">
        {realm && <MarketPerformancePanel realm={realm} />}
      </TabsContent>

      <TabsContent value="demand" className="space-y-4 animate-fade-in">
        <DemandFulfillmentPanel
          sessionId={sessionId}
          currentTurn={currentTurn}
          playerName={currentPlayerName}
          cities={cities}
        />
        <NeutralNodeContributionPanel sessionId={sessionId} playerName={currentPlayerName} />
      </TabsContent>

      <TabsContent value="share" className="space-y-4 animate-fade-in">
        <MarketSharePanel sessionId={sessionId} playerName={currentPlayerName} currentTurn={currentTurn} />
        {onTabChange && (
          <button type="button" className="text-sm text-primary hover:underline" onClick={() => onTabChange("trade")}>
            Otevřít obchodní dohody ve správě říše →
          </button>
        )}
      </TabsContent>

      <TabsContent value="supply" className="space-y-4 animate-fade-in">
        <SupplyChainPanel
          sessionId={sessionId}
          playerName={currentPlayerName}
          currentTurn={currentTurn}
        />
      </TabsContent>

      <TabsContent value="systems" className="space-y-4 animate-fade-in">
        <TradeSystemsSubTab sessionId={sessionId} playerName={currentPlayerName} />
        {realm && <StrategicResourcesDetail realm={realm} />}
      </TabsContent>
    </Tabs>
  );
};

export default MarketsHub;
