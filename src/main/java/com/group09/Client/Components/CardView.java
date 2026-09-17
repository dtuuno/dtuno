package com.group09.Client.Components;

import com.group09.Client.ImageLoader;
import com.group09.Uno.Card;
import javafx.scene.image.Image;
import javafx.scene.image.ImageView;
import javafx.scene.layout.StackPane;
import javafx.scene.paint.Color;
import javafx.scene.shape.Rectangle;

public class CardView extends StackPane {

    private static final double CARD_W = 70;
    private static final double CARD_H = 105;
    private static final double CARD_ARC = 14;

    private final ImageView imageView = new ImageView();

    public CardView(Card card, boolean canPlayCard, boolean playersTurn) {
        setPrefSize(CARD_W, CARD_H);

        imageView.setPreserveRatio(true);
        imageView.setFitWidth(CARD_W);
        imageView.setFitHeight(CARD_H);

        Image img = ImageLoader.loadCardImage(card);
        imageView.setImage(img);

        getChildren().add(imageView);

        if (!playersTurn) {
            Rectangle darkOverlay = new Rectangle(CARD_W, CARD_H);
            darkOverlay.setArcWidth(CARD_ARC);
            darkOverlay.setArcHeight(CARD_ARC);
            darkOverlay.setFill(Color.rgb(0, 0, 0, 0.45));
            getChildren().add(darkOverlay);
        }

        if (canPlayCard) {
            Rectangle border = new Rectangle(CARD_W, CARD_H);
            border.setArcWidth(CARD_ARC);
            border.setArcHeight(CARD_ARC);
            border.setFill(Color.TRANSPARENT);
            border.setStroke(Color.LIMEGREEN);
            border.setStrokeWidth(3);

            getChildren().add(border);
        }
    }

}
