import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShoppingCart, TrendingUp } from 'lucide-react';
import { useComboBet } from '@/contexts/ComboBetContext';
import { ComboBetBasket } from './ComboBetBasket';

export function FloatingComboBet() {
  const { selections, getTotalOdds } = useComboBet();
  const [isBasketOpen, setIsBasketOpen] = useState(false);

  if (selections.length === 0) return null;

  const totalOdds = getTotalOdds();

  return (
    <>
      <div className="fixed bottom-20 right-4 z-40">
        <Button
          onClick={() => setIsBasketOpen(true)}
          size="lg"
          className="bg-primary hover:bg-primary/90 shadow-lg rounded-full px-6 py-3 h-auto"
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <ShoppingCart className="h-5 w-5" />
              <Badge 
                variant="secondary" 
                className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
              >
                {selections.length}
              </Badge>
            </div>
            
            <div className="flex flex-col items-start text-left">
              <span className="text-sm font-medium">Pari Combiné</span>
              <div className="flex items-center gap-1 text-xs">
                <TrendingUp className="h-3 w-3" />
                <span>Cote: {totalOdds.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </Button>
      </div>

      <ComboBetBasket 
        isOpen={isBasketOpen} 
        onClose={() => setIsBasketOpen(false)} 
      />
    </>
  );
}