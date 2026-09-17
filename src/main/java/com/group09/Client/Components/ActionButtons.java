package com.group09.Client.Components;

import com.group09.Client.GameController.GameController;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.control.Button;
import javafx.scene.layout.HBox;

public class ActionButtons extends HBox {

    public ActionButtons(GameController controller, Runnable onUpdate, Runnable onDrawCard) {
        setSpacing(12);
        setPadding(new Insets(10));

        Button drawCardButton = new Button("Draw Card");
        Button unoButton = new Button("UNO");
        Button finishTurnButton = new Button("Finish Turn");

        drawCardButton.setOnAction(e -> onDrawCard.run());

        unoButton.setOnAction(e -> {
            controller.uno();
            onUpdate.run();
        });

        finishTurnButton.setOnAction(e -> controller.finishedTurn());

        getChildren().addAll(drawCardButton, unoButton, finishTurnButton);
    }
}
