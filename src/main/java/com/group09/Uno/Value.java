package com.group09.Uno;

public enum Value {
    ZERO,
    ONE,
    TWO,
    THREE,
    FOUR,
    FIVE,
    SIX,
    SEVEN,
    EIGHT,
    NINE,
    SKIP,
    REVERSE,
    DRAW_TWO,
    CHOOSE_COLOR,
    DRAW_FOUR;

    public boolean isSkipping(int playerCount) {
        return switch (this) {
            case SKIP -> true;
            case REVERSE -> playerCount == 2;
            default -> false;
        };
    }
    public int getCardsToBeDrawn(){
        return switch (this) {
            case DRAW_TWO -> 2;
            case DRAW_FOUR -> 4;
            default -> 0;
        };
    }
}
