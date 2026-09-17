package com.group09.Client;

import com.group09.Client.Components.CardView;
import com.group09.Client.GameController.GameController;
import com.group09.Uno.Card;
import javafx.scene.layout.Pane;
import javafx.scene.layout.StackPane;

import java.util.List;
import java.util.function.IntFunction;
import java.util.function.Supplier;

import static com.group09.Client.GameLayoutConfig.CARD_HEIGHT;
import static com.group09.Client.GameLayoutConfig.CARD_WIDTH;
import static com.group09.Client.GameLayoutConfig.HAND_IDEAL_GAP;
import static com.group09.Client.GameLayoutConfig.MAX_OVERLAP;

public class PlayerHandPane extends Pane {

    private static final String CARD_BASE_ORDER_KEY = "player-hand-base-order";

    private final GameController controller;
    private final Supplier<StackPane> discardPileSupplier;
    private final IntFunction<Boolean> playCardAction;

    public PlayerHandPane(
            GameController controller,
            Supplier<StackPane> discardPileSupplier,
            IntFunction<Boolean> playCardAction
    ) {
        this.controller = controller;
        this.discardPileSupplier = discardPileSupplier;
        this.playCardAction = playCardAction;
        setPrefHeight(CARD_HEIGHT + 30);
    }

    public void rebuild(double width) {
        setPrefWidth(width);
        getChildren().clear();

        List<Card> hand = controller.getMyPlayerHand();
        int count = hand.size();
        double step = computeHandStepPx(count, width);
        double startX = computeHandStartX(count, step, width);

        for (int i = 0; i < count; i++) {
            Card card = hand.get(i);

            CardView cv = new CardView(
                    card,
                    controller.canPlayCard(card),
                    controller.getCurrentPlayer() == controller.getMyPlayerId()
            );

            cv.setLayoutX(startX + i * step);
            cv.setLayoutY(20);

            double rotation = (count > 20) ? 0 : (i - (count - 1) / 2.0) * 1.8;
            cv.setRotate(rotation);
            setCardBaseViewOrder(cv, i);

            final int cardIndex = i;

            cv.setOnMouseEntered(e -> {
                cv.setScaleX(1.08);
                cv.setScaleY(1.08);
                cv.setTranslateY(-14);
                elevateCardView(cv);
            });

            cv.setOnMouseExited(e -> {
                if (!cv.isPressed()) {
                    cv.setScaleX(1.0);
                    cv.setScaleY(1.0);
                    cv.setTranslateY(0);
                    restoreCardViewOrder(cv);
                }
            });

            cv.setOnMousePressed(e -> elevateCardView(cv));

            cv.setOnMouseDragged(e -> {
                cv.setTranslateX(
                        e.getSceneX()
                                - (cv.localToScene(0, 0).getX() + cv.getBoundsInLocal().getWidth() / 2.0)
                                + cv.getTranslateX());
                cv.setTranslateY(
                        e.getSceneY()
                                - (cv.localToScene(0, 0).getY() + cv.getBoundsInLocal().getHeight() / 2.0)
                                + cv.getTranslateY());
                e.consume();
            });

            cv.setOnMouseReleased(e -> {
                StackPane discard = discardPileSupplier.get();
                boolean droppedOnDiscard = discard != null
                        && discard.localToScene(discard.getBoundsInLocal()).intersects(
                        cv.localToScene(cv.getBoundsInLocal())
                );

                if (droppedOnDiscard) {
                    boolean accepted = playCardAction.apply(cardIndex);
                    if (!accepted) {
                        resetCardView(cv);
                    }
                } else {
                    resetCardView(cv);
                }
                e.consume();
            });

            getChildren().add(cv);
        }
    }

    private double computeHandStepPx(int cardCount, double availableWidth) {
        if (cardCount <= 1) return CARD_WIDTH;

        double leftMargin = 40;
        double rightMargin = 40;
        double available = availableWidth - leftMargin - rightMargin;

        double idealStep = CARD_WIDTH + HAND_IDEAL_GAP;
        double idealSpan = CARD_WIDTH + (cardCount - 1) * idealStep;

        if (idealSpan <= available) {
            return idealStep;
        }

        double minStep = CARD_WIDTH * (1.0 - MAX_OVERLAP);
        double neededStep = (available - CARD_WIDTH) / (cardCount - 1);

        return Math.max(minStep, neededStep);
    }

    private double computeHandStartX(int cardCount, double step, double availableWidth) {
        double span = (cardCount <= 0) ? 0 : (CARD_WIDTH + (cardCount - 1) * step);
        return (availableWidth - span) / 2.0;
    }

    private void setCardBaseViewOrder(CardView cardView, int index) {
        cardView.getProperties().put(CARD_BASE_ORDER_KEY, -index);
        cardView.setViewOrder(-index);
    }

    private void elevateCardView(CardView cardView) {
        cardView.setViewOrder(-1000);
    }

    private void restoreCardViewOrder(CardView cardView) {
        Object raw = cardView.getProperties().get(CARD_BASE_ORDER_KEY);
        if (raw instanceof Number number) {
            cardView.setViewOrder(number.doubleValue());
        } else {
            cardView.setViewOrder(0);
        }
    }

    private void resetCardView(CardView cv) {
        cv.setTranslateX(0);
        cv.setTranslateY(0);
        cv.setScaleX(1.0);
        cv.setScaleY(1.0);
        restoreCardViewOrder(cv);
    }
}
