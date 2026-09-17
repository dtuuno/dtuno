package com.group09.Client;

import com.group09.Client.Components.ActionButtons;
import com.group09.Client.GameController.GameController;
import com.group09.Client.Navigation.NavigationController;
import javafx.animation.FadeTransition;
import javafx.animation.ParallelTransition;
import javafx.animation.ScaleTransition;
import javafx.geometry.Insets;
import javafx.scene.Parent;
import javafx.scene.control.Button;
import javafx.scene.layout.*;
import javafx.scene.text.Font;
import javafx.scene.text.Text;
import javafx.util.Duration;
import static com.group09.Client.GameLayoutConfig.*;

public class GameView {

    private final BorderPane root;
    private final GameController controller;
    private final PlayfieldPane playfield;
    private final PlayerHandPane playerHand;
    private final GameAnimations animations;

    private double width;
    private double height;

    public GameView(NavigationController nav, GameController gameController, double width, double height) {
        controller = gameController;

        this.width = width;
        this.height = height;

        Button back = new Button("Back to Startscreen");
        back.setOnAction(e -> nav.showStartscreen());

        HBox topBar = new HBox(back);
        topBar.setPadding(new Insets(10));
        topBar.setBackground(new Background(new BackgroundFill(
                UIConstants.TOP_BAR_BACKGROUND, CornerRadii.EMPTY, Insets.EMPTY
        )));

        StackPane main = new StackPane();
        main.setBackground(new Background(new BackgroundFill(
                UIConstants.APP_BACKGROUND, CornerRadii.EMPTY, Insets.EMPTY
        )));

        playfield = new PlayfieldPane(controller);
        playerHand = new PlayerHandPane(controller, playfield::getDiscardPile, controller::playCard);
        animations = new GameAnimations(controller, playfield, playerHand, this::redraw, () -> this.width);

        controller.setCallback(this::redraw);
        controller.setOpponentDrawCallback(animations::enqueueOpponentDraw);
        controller.setOpponentPlayCallback(animations::animateOpponentPlayCard);
        controller.setUnoShoutCallback(this::showUnoNotification);

        redraw();
        main.getChildren().add(playfield);

        main.widthProperty().addListener((obs, oldW, newW) -> {
            double newWidth = newW.doubleValue();
            if (newWidth <= 0 || Math.abs(newWidth - this.width) < 0.5) {
                return;
            }
            this.width = newWidth;
            redraw();
        });

        main.heightProperty().addListener((obs, oldH, newH) -> {
            double newHeight = newH.doubleValue();
            if (newHeight <= 0 || Math.abs(newHeight - this.height) < 0.5) {
                return;
            }
            this.height = newHeight;
            redraw();
        });

        root = new BorderPane();
        root.setTop(topBar);
        root.setCenter(main);
    }

    public Parent getRoot() {
        return root;
    }

    private void redraw() {
        playfield.rebuild(width, height);
        playerHand.rebuild(width);

        ActionButtons buttons = new ActionButtons(controller, this::redraw, animations::animatePlayerDraw);
        buttons.applyCss();
        buttons.layout();

        double buttonsH = buttons.prefHeight(-1);
        double handH = playerHand.getPrefHeight();

        double totalBottomH =
                HAND_TOP_PADDING
                        + handH
                        + BUTTONS_GAP_BELOW_HAND
                        + buttonsH
                        + HAND_BOTTOM_PADDING;

        double baseYNoClamp = height - SCREEN_BOTTOM_MARGIN - totalBottomH;
        double baseY = Math.max(baseYNoClamp, playfield.getTableBottomY() + 10);

        double upwardShift = Math.max(0, baseY - baseYNoClamp);
        playfield.setTranslateY(-upwardShift);

        playerHand.setLayoutY(baseY + HAND_TOP_PADDING);
        playerHand.setLayoutX(0);
        playfield.getChildren().add(playerHand);

        double buttonsX = (width - buttons.prefWidth(-1)) / 2.0;
        double buttonsY = playerHand.getLayoutY() + handH + BUTTONS_GAP_BELOW_HAND;

        buttons.setLayoutX(buttonsX);
        buttons.setLayoutY(buttonsY);

        playfield.getChildren().add(buttons);
    }

    private void showUnoNotification(String playerName) {
        Text banner = new Text(playerName + " called UNO!");
        banner.setFont(Font.font(UIConstants.FONT_PRIMARY, 48));
        banner.setFill(UIConstants.TEXT_HIGHLIGHT);
        banner.setStroke(UIConstants.TEXT_PRIMARY);
        banner.setStrokeWidth(2);
        banner.setOpacity(0);
        banner.setX(playfield.getCenterX() - 150);
        banner.setY(playfield.getCenterY());

        playfield.getChildren().add(banner);
        banner.toFront();

        ScaleTransition scaleUp = new ScaleTransition(Duration.millis(300), banner);
        scaleUp.setFromX(0.5);
        scaleUp.setFromY(0.5);
        scaleUp.setToX(1.2);
        scaleUp.setToY(1.2);

        FadeTransition fadeIn = new FadeTransition(Duration.millis(300), banner);
        fadeIn.setFromValue(0);
        fadeIn.setToValue(1);

        FadeTransition fadeOut = new FadeTransition(Duration.millis(1200), banner);
        fadeOut.setFromValue(1);
        fadeOut.setToValue(0);
        fadeOut.setDelay(Duration.millis(500));

        ParallelTransition intro = new ParallelTransition(scaleUp, fadeIn);
        intro.setOnFinished(e -> fadeOut.play());
        fadeOut.setOnFinished(e -> playfield.getChildren().remove(banner));

        intro.play();
    }
}
