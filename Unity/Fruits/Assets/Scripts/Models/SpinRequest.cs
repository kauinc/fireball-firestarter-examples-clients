using Fireball.Game.Client;
using Fireball.Game.Client.Models;

namespace FruitsSample
{
    public class SpinRequest : BaseRequest
    {
        public long BetAmount;
        public Symbol[] TestSymbols;

        public SpinRequest(long betAmount, Symbol[] testSymbols, FireballSession session)
            : base(GameMessages.SPIN_REQUEST, session)
        {
            BetAmount = betAmount;
            TestSymbols = testSymbols;
        }
    }
}