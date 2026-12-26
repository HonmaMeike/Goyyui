package io.github.honmameike.lasttrain;

/**
 * Native-only impression value. A platform estimate is not a settlement.
 * Contains neither the game's receipt nor the player's or ad unit's ID.
 * No analytics transport is installed in the game.
 */
final class AdRevenue {
    interface Listener {
        void onPaid(AdRevenue event);
    }
    static final Listener NONE = event -> {};

    final String provider, placement, currency;
    final long valueMicros;
    final int precision;

    AdRevenue(String provider, String placement, long valueMicros, String currency, int precision) {
        this.provider = provider;
        this.placement = placement;
        this.valueMicros = valueMicros;
        this.currency = currency;
        this.precision = precision;
    }
}
