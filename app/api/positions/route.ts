import { NextRequest, NextResponse } from 'next/server';
import { createPublicClient, http } from 'viem';
import { base } from 'viem/chains';
import { UNISWAP_V3_ADDRESSES } from '@/lib/contracts/addresses';
import { NONFUNGIBLE_POSITION_MANAGER_ABI, UNISWAP_V3_FACTORY_ABI } from '@/lib/contracts/abis';
import { TOKEN_METADATA } from '@/lib/contracts/addresses';
import { tickToPrice } from '@/lib/uniswap/tick-math';

const client = createPublicClient({
  chain: base,
  transport: http(),
});

const positionManagerAddress = UNISWAP_V3_ADDRESSES.base.nonfungiblePositionManager;
const factoryAddress = UNISWAP_V3_ADDRESSES.base.factory;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get('address');

  if (!address) {
    return NextResponse.json({ error: 'Address is required' }, { status: 400 });
  }

  try {
    // Get number of positions
    const balance = await client.readContract({
      address: positionManagerAddress,
      abi: NONFUNGIBLE_POSITION_MANAGER_ABI,
      functionName: 'balanceOf',
      args: [address as `0x${string}`],
    });

    const positionCount = Number(balance);

    if (positionCount === 0) {
      return NextResponse.json({ positions: [], count: 0 });
    }

    // Get all token IDs
    const tokenIdPromises = Array.from({ length: positionCount }, (_, i) =>
      client.readContract({
        address: positionManagerAddress,
        abi: NONFUNGIBLE_POSITION_MANAGER_ABI,
        functionName: 'tokenOfOwnerByIndex',
        args: [address as `0x${string}`, BigInt(i)],
      })
    );

    const tokenIds = await Promise.all(tokenIdPromises);

    // Get position data for each token ID
    const positionPromises = tokenIds.map((tokenId) =>
      client.readContract({
        address: positionManagerAddress,
        abi: NONFUNGIBLE_POSITION_MANAGER_ABI,
        functionName: 'positions',
        args: [tokenId],
      })
    );

    const positionsData = await Promise.all(positionPromises);

    // Get pool addresses
    const poolPromises = positionsData.map((data) => {
      const [, , token0, token1, fee] = data;
      return client.readContract({
        address: factoryAddress,
        abi: UNISWAP_V3_FACTORY_ABI,
        functionName: 'getPool',
        args: [token0, token1, fee],
      });
    });

    const poolAddresses = await Promise.all(poolPromises);

    // Build response
    const positions = positionsData
      .map((data, index) => {
        const [, , token0, token1, fee, tickLower, tickUpper, liquidity, , , tokensOwed0, tokensOwed1] = data;

        // Skip closed positions
        if (liquidity === BigInt(0)) return null;

        const token0Meta = TOKEN_METADATA[token0] || { symbol: token0.slice(0, 6), decimals: 18 };
        const token1Meta = TOKEN_METADATA[token1] || { symbol: token1.slice(0, 6), decimals: 18 };

        return {
          tokenId: tokenIds[index].toString(),
          token0,
          token1,
          fee: Number(fee),
          tickLower: Number(tickLower),
          tickUpper: Number(tickUpper),
          liquidity: liquidity.toString(),
          tokensOwed0: tokensOwed0.toString(),
          tokensOwed1: tokensOwed1.toString(),
          poolAddress: poolAddresses[index],
          token0Symbol: token0Meta.symbol,
          token1Symbol: token1Meta.symbol,
          token0Decimals: token0Meta.decimals,
          token1Decimals: token1Meta.decimals,
          priceLower: tickToPrice(Number(tickLower)),
          priceUpper: tickToPrice(Number(tickUpper)),
        };
      })
      .filter((p) => p !== null);

    return NextResponse.json({ positions, count: positions.length });
  } catch (error) {
    console.error('Error fetching positions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch positions', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}
