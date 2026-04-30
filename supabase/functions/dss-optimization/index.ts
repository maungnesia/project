import "jsr:@supabase/functions-js/edge-runtime.d.ts";

interface OptimizationInput {
  target_output: number;
  available_workers: number;
  available_stations: number;
  optimization_type: 'minimize_cost' | 'minimize_time' | 'balanced';
  constraints: {
    max_workers_per_station: number;
    min_efficiency: number;
    shift_hours: number;
  };
}

interface OptimizationAlternative {
  id: string;
  name: string;
  workers_per_station: number;
  total_stations: number;
  estimated_output: number;
  efficiency: number;
  cost_score: number;
  time_score: number;
  recommendation_score: number;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }

  try {
    const input: OptimizationInput = await req.json();

    const {
      target_output,
      available_workers,
      available_stations,
      optimization_type,
      constraints
    } = input;

    const shiftHours = constraints.shift_hours || 8;
    const maxWps = constraints.max_workers_per_station || 5;
    const minEff = constraints.min_efficiency || 70;

    const cycleTime = (shiftHours * 60) / target_output;
    const baseOutputPerWorker = shiftHours * 2;

    const alternatives: OptimizationAlternative[] = [];

    for (let wps = 1; wps <= Math.min(maxWps, Math.floor(available_workers / available_stations)); wps++) {
      const totalStations = Math.min(available_stations, Math.ceil(available_workers / wps));
      const effectiveWorkers = totalStations * wps;
      const estimatedOutput = Math.floor((effectiveWorkers * baseOutputPerWorker) / shiftHours);

      const stationUtilization = Math.min(100, (effectiveWorkers / available_workers) * 100);
      const workerEfficiency = 85 + (wps * 2) - (wps > 3 ? (wps - 3) * 5 : 0);
      const processEfficiency = Math.min(95, workerEfficiency * (stationUtilization / 100));
      const efficiency = Math.max(0, Math.min(95, processEfficiency));

      if (efficiency >= minEff && estimatedOutput >= target_output * 0.8) {
        const laborCost = wps * totalStations * 100;
        const overheadCost = totalStations * 50;
        const totalCost = laborCost + overheadCost;
        const maxCost = maxWps * available_stations * 100 + available_stations * 50;
        const costScore = 100 - ((totalCost / maxCost) * 100);

        const productionTime = (target_output * cycleTime) / (efficiency / 100);
        const minTime = (target_output * cycleTime) / 0.95;
        const timeScore = 100 - ((productionTime - minTime) / minTime) * 100;

        let recommendationScore: number;
        switch (optimization_type) {
          case 'minimize_cost':
            recommendationScore = costScore * 0.7 + timeScore * 0.3;
            break;
          case 'minimize_time':
            recommendationScore = costScore * 0.3 + timeScore * 0.7;
            break;
          case 'balanced':
          default:
            recommendationScore = (costScore + timeScore) / 2;
        }

        alternatives.push({
          id: crypto.randomUUID(),
          name: `Alternatif ${alternatives.length + 1}`,
          workers_per_station: wps,
          total_stations: totalStations,
          estimated_output: estimatedOutput,
          efficiency: Number(efficiency.toFixed(1)),
          cost_score: Number(Math.max(0, costScore).toFixed(1)),
          time_score: Number(Math.max(0, timeScore).toFixed(1)),
          recommendation_score: Number(Math.max(0, recommendationScore).toFixed(1))
        });
      }
    }

    alternatives.sort((a, b) => b.recommendation_score - a.recommendation_score);

    const topAlternatives = alternatives.slice(0, 5);

    return new Response(
      JSON.stringify({
        success: true,
        alternatives: topAlternatives,
        metadata: {
          cycle_time: Number(cycleTime.toFixed(2)),
          total_combinations_analyzed: alternatives.length,
          optimization_type
        }
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );

  } catch (error) {
    console.error("Optimization error:", error);
    return new Response(
      JSON.stringify({
        error: "Optimization failed",
        message: error instanceof Error ? error.message : "Unknown error"
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
});
