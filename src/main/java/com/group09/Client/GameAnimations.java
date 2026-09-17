package com.group09.Client;

import com.group09.Client.Components.CardView;
import com.group09.Client.GameController.GameController;
import com.group09.Uno.Card;
import javafx.animation.ParallelTransition;
import javafx.animation.ScaleTransition;
import javafx.animation.TranslateTransition;
import javafx.geometry.Point2D;
import javafx.scene.layout.StackPane;
import javafx.util.Duration;

import java.util.ArrayDeque;
import java.util.Queue;
import java.util.function.DoubleSupplier;

public class GameAnimations {

    private final GameController controller;
    private final PlayfieldPane playfield;
    private final PlayerHandPane playerHand;
    private final Runnable refresh;
    private final DoubleSupplier widthSupplier;

    private final Queue<Integer> opponentDrawQueue = new ArrayDeque<>();
    private boolean opponentDrawAnimating;

    public GameAnimations(
            GameController controller,
            PlayfieldPane playfield,
            PlayerHandPane playerHand,
            Runnable refresh,
            DoubleSupplier widthSupplier
    ) {
        this.controller = controller;
        this.playfield = playfield;
        this.playerHand = playerHand;
        this.refresh = refresh;
        this.widthSupplier = widthSupplier;
    }

    public void animatePlayerDraw() {
        CardView flying = new CardView(null, false, true);
        playfield.getChildren().add(flying);
        flying.toFront();

        StackPane deckPile = playfield.getDeckPile();
        if (deckPile == null) return;

        Point2D startScene = deckPile.localToScene(
                deckPile.getBoundsInLocal().getMinX(),
                deckPile.getBoundsInLocal().getMinY()
        );
        Point2D start = playfield.sceneToLocal(startScene);

        double targetX;
        double targetY;

        if (!playerHand.getChildren().isEmpty()) {
            var lastNode = playerHand.getChildren().get(playerHand.getChildren().size() - 1);
            Point2D lastScene = lastNode.localToScene(
                    lastNode.getBoundsInLocal().getMaxX(),
                    lastNode.getBoundsInLocal().getMinY()
            );
            Point2D last = playfield.sceneToLocal(lastScene);
            targetX = last.getX() + 12;
            targetY = last.getY();
        } else {
            Point2D handScene = playerHand.localToScene(
                    playerHand.getBoundsInLocal().getMinX(),
                    playerHand.getBoundsInLocal().getMinY()
            );
            Point2D handLocal = playfield.sceneToLocal(handScene);
            targetX = handLocal.getX() + widthSupplier.getAsDouble() * 0.5;
            targetY = handLocal.getY();
        }

        flying.setLayoutX(start.getX());
        flying.setLayoutY(start.getY());

        TranslateTransition move = new TranslateTransition(Duration.millis(280), flying);
        move.setToX(targetX - start.getX());
        move.setToY(targetY - start.getY());

        ScaleTransition pop = new ScaleTransition(Duration.millis(280), flying);
        pop.setFromX(1.0);
        pop.setFromY(1.0);
        pop.setToX(1.05);
        pop.setToY(1.05);

        ParallelTransition pt = new ParallelTransition(move, pop);
        pt.setOnFinished(e -> {
            playfield.getChildren().remove(flying);
            controller.drawCard();
            refresh.run();
        });
        pt.play();
    }

    public void animateOpponentPlayCard(int playerId, Card card) {
        Point2D start = playfield.getOpponentHandTarget(playerId);
        if (start == null) return;

        CardView flying = new CardView(card, false, true);
        playfield.getChildren().add(flying);
        flying.toFront();

        flying.setLayoutX(start.getX());
        flying.setLayoutY(start.getY());

        StackPane discardPile = playfield.getDiscardPile();
        if (discardPile == null) return;

        double targetX = discardPile.getLayoutX();
        double targetY = discardPile.getLayoutY();

        TranslateTransition move = new TranslateTransition(Duration.millis(280), flying);
        move.setToX(targetX - start.getX());
        move.setToY(targetY - start.getY());

        ScaleTransition scale = new ScaleTransition(Duration.millis(280), flying);
        scale.setFromX(1.0);
        scale.setFromY(1.0);
        scale.setToX(1.05);
        scale.setToY(1.05);

        ParallelTransition pt = new ParallelTransition(move, scale);
        pt.setOnFinished(e -> {
            playfield.getChildren().remove(flying);
            refresh.run();
        });
        pt.play();
    }

    public void enqueueOpponentDraw(int playerId) {
        opponentDrawQueue.add(playerId);
        if (!opponentDrawAnimating) processNextOpponentDraw();
    }

    private void processNextOpponentDraw() {
        Integer playerId = opponentDrawQueue.poll();
        if (playerId == null) {
            opponentDrawAnimating = false;
            refresh.run();
            return;
        }
        opponentDrawAnimating = true;
        animateOpponentDraw(playerId);
    }

    private void animateOpponentDraw(int playerId) {
        CardView flying = new CardView(null, false, true);
        playfield.getChildren().add(flying);
        flying.toFront();

        StackPane deckPile = playfield.getDeckPile();
        if (deckPile == null) return;

        double startX = deckPile.getLayoutX();
        double startY = deckPile.getLayoutY();

        Point2D target = playfield.getOpponentHandTarget(playerId);
        if (target == null) return;

        flying.setLayoutX(startX);
        flying.setLayoutY(startY);

        TranslateTransition move = new TranslateTransition(Duration.millis(280), flying);
        move.setToX(target.getX() - startX);
        move.setToY(target.getY() - startY);

        ScaleTransition scale = new ScaleTransition(Duration.millis(280), flying);
        scale.setFromX(1.0);
        scale.setFromY(1.0);
        scale.setToX(1.05);
        scale.setToY(1.05);

        ParallelTransition pt = new ParallelTransition(move, scale);
        pt.setOnFinished(e -> {
            playfield.getChildren().remove(flying);
            processNextOpponentDraw();
        });
        pt.play();
    }
}
