package com.group09.Client;

import com.group09.Client.Components.CardView;
import com.group09.Client.GameController.GameController;
import com.group09.Uno.Player;
import javafx.geometry.Point2D;
import javafx.scene.layout.Pane;
import javafx.scene.layout.StackPane;
import javafx.scene.shape.Rectangle;
import javafx.scene.text.Font;
import javafx.scene.text.Text;

import java.util.List;

import static com.group09.Client.GameLayoutConfig.CARD_HEIGHT;
import static com.group09.Client.GameLayoutConfig.CARD_WIDTH;
import static com.group09.Client.GameLayoutConfig.OVERLAP_FACTOR;

public class PlayfieldPane extends Pane {

    private final GameController controller;

    private double width;
    private double height;

    private double tableW;
    private double tableH;
    private double tableX;
    private double tableY;
    private double centerX;
    private double centerY;

    private Rectangle table;
    private Text tableText;

    private StackPane deckPile;
    private StackPane discardPile;

    public PlayfieldPane(GameController controller) {
        this.controller = controller;
    }

    public void rebuild(double width, double height) {
        this.width = width;
        this.height = height;

        setPrefSize(width, height);
        getChildren().clear();

        buildTable();
        buildCardPiles();
        getChildren().addAll(table, tableText, deckPile, discardPile);

        buildOpponents();
    }

    private void buildTable() {
        tableW = width * 0.78;
        tableH = height * 0.58;

        tableX = (width - tableW) / 2.0;
        tableY = (height - tableH) / 2.0 - 30;

        centerX = width / 2.0;
        centerY = tableY + tableH / 2.0;

        table = new Rectangle(tableW, tableH);
        table.setArcWidth(40);
        table.setArcHeight(40);
        table.setFill(UIConstants.TABLE_FILL);
        table.setStroke(UIConstants.TABLE_STROKE);
        table.setStrokeWidth(6);
        table.setLayoutX(tableX);
        table.setLayoutY(tableY);

        tableText = new Text("UNO TABLE");
        tableText.setFill(UIConstants.TABLE_TEXT);
        tableText.setFont(Font.font(UIConstants.FONT_PRIMARY, 20));
        tableText.setX(tableX + 20);
        tableText.setY(tableY + 35);
    }

    private void buildCardPiles() {
        deckPile = new StackPane();

        int visibleCards = Math.min(5, controller.getDeckSize());
        double offset = 3;

        for (int i = 0; i < visibleCards; i++) {
            CardView back = new CardView(null, false, true);
            back.setTranslateX(i * offset);
            back.setTranslateY(i * offset);
            deckPile.getChildren().add(back);
        }

        discardPile = new CardView(controller.getFaceUpCard(), false, true);

        deckPile.setLayoutX(centerX - 130);
        deckPile.setLayoutY(centerY - CARD_HEIGHT / 2.0);

        discardPile.setLayoutX(centerX + 60);
        discardPile.setLayoutY(centerY - CARD_HEIGHT / 2.0);
    }

    private void buildOpponents() {
        List<Player> opponentPlayers = controller.getOpponentPlayers();
        int totalPlayers = controller.getPlayersSize();
        int opponents = totalPlayers - 1;

        if (opponents >= 1) {
            int playerId = opponentPlayers.get(0).getPlayerID();
            int topCount = controller.getOpponentHandSize(playerId);
            Pane topOpponent = createFaceDownHandHorizontal(topCount, playerId);

            double topY = centerY - CARD_HEIGHT / 2.0 - 175;
            double topX = centerX - (handSpanHorizontal(topCount) / 2.0);

            topOpponent.setLayoutX(topX);
            topOpponent.setLayoutY(topY);

            Text topOpponentName = createOpponentNameText(opponentPlayers.getFirst().getPlayerName());
            topOpponentName.setX(centerX - CARD_WIDTH / 2.0);
            topOpponentName.setY(topY - UIConstants.CARD_PADDING);
            getChildren().add(topOpponent);
            getChildren().add(topOpponentName);
        }

        if (opponents >= 2) {
            int playerId = opponentPlayers.get(1).getPlayerID();
            int leftCount = controller.getOpponentHandSize(playerId);
            Pane leftOpponent = createFaceDownHandVertical(leftCount, playerId);

            double leftX = tableX + 40;
            double leftY = centerY - (handSpanVertical(leftCount) / 2.0);

            leftOpponent.setLayoutX(leftX);
            leftOpponent.setLayoutY(leftY);

            Text leftOpponentName = createOpponentNameText(opponentPlayers.get(1).getPlayerName());
            leftOpponentName.setRotate(-90);
            leftOpponentName.setX(leftX - CARD_WIDTH - UIConstants.CARD_PADDING);
            leftOpponentName.setY(leftY + (handSpanVertical(leftCount) / 2.0) + 6);
            getChildren().add(leftOpponent);
            getChildren().add(leftOpponentName);
        }

        if (opponents >= 3) {
            int playerId = opponentPlayers.get(2).getPlayerID();
            int rightCount = controller.getOpponentHandSize(playerId);
            Pane rightOpponent = createFaceDownHandVertical(rightCount, playerId);

            double rightX = tableX + tableW - 40 - CARD_WIDTH;
            double rightY = centerY - (handSpanVertical(rightCount) / 2.0);

            rightOpponent.setLayoutX(rightX);
            rightOpponent.setLayoutY(rightY);
            rightOpponent.setRotate(180);

            Text rightOpponentName = createOpponentNameText(opponentPlayers.get(2).getPlayerName());
            rightOpponentName.setRotate(90);
            rightOpponentName.setX(rightX + CARD_WIDTH + UIConstants.CARD_PADDING);
            rightOpponentName.setY(rightY + (handSpanVertical(rightCount) / 2.0) + 6);
            getChildren().add(rightOpponent);
            getChildren().add(rightOpponentName);
        }
    }

    private Text createOpponentNameText(String name) {
        Text t = new Text(name);
        t.setFill(UIConstants.TEXT_PRIMARY);
        t.setFont(Font.font(UIConstants.FONT_PRIMARY, 14));
        return t;
    }

    private Pane createFaceDownHandHorizontal(int cardCount, int player) {
        Pane hand = new Pane();
        double step = overlapStepPx();
        for (int i = 0; i < cardCount; i++) {
            CardView back = new CardView(null, false, player == controller.getCurrentPlayer());
            back.setLayoutX(i * step);
            back.setLayoutY(0);
            hand.getChildren().add(back);
        }
        hand.setPrefSize(handSpanHorizontal(cardCount), CARD_HEIGHT);
        return hand;
    }

    private Pane createFaceDownHandVertical(int cardCount, int player) {
        Pane hand = new Pane();
        double step = overlapStepPx();
        for (int i = 0; i < cardCount; i++) {
            CardView back = new CardView(null, false, player == controller.getCurrentPlayer());
            back.setRotate(90);
            back.setLayoutX(0);
            back.setLayoutY(i * step);
            hand.getChildren().add(back);
        }
        hand.setPrefSize(CARD_WIDTH, handSpanVertical(cardCount));
        return hand;
    }

    private double handSpanHorizontal(int cardCount) {
        if (cardCount <= 0) return 0;
        return CARD_WIDTH + (cardCount - 1) * overlapStepPx();
    }

    private double handSpanVertical(int cardCount) {
        if (cardCount <= 0) return 0;
        return CARD_HEIGHT + (cardCount - 1) * overlapStepPx();
    }

    private double overlapStepPx() {
        return CARD_WIDTH * OVERLAP_FACTOR;
    }

    public StackPane getDeckPile() {
        return deckPile;
    }

    public StackPane getDiscardPile() {
        return discardPile;
    }

    public double getTableBottomY() {
        return tableY + tableH;
    }

    public double getCenterX() {
        return centerX;
    }

    public double getCenterY() {
        return centerY;
    }

    public Point2D getOpponentHandTarget(int playerId) {
        List<Player> opponents = controller.getOpponentPlayers();

        for (int i = 0; i < opponents.size(); i++) {
            if (opponents.get(i).getPlayerID() == playerId) {
                return switch (i) {
                    case 0 -> new Point2D(centerX, centerY - 200);
                    case 1 -> new Point2D(tableX + 20, centerY);
                    case 2 -> new Point2D(tableX + tableW - 20, centerY);
                    default -> null;
                };
            }
        }
        return null;
    }
}
