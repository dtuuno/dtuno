package com.group09.Client.Components;

import com.group09.Client.GameController.GameController;
import com.group09.Client.UIConstants;
import com.group09.Uno.Color;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Scene;
import javafx.scene.control.Label;
import javafx.scene.input.MouseButton;
import javafx.scene.layout.*;
import javafx.scene.paint.Paint;
import javafx.scene.shape.Rectangle;
import javafx.scene.text.Font;
import javafx.stage.Modality;
import javafx.stage.Stage;
import javafx.stage.StageStyle;

public class ChooseColorPopup extends Stage {

    private static final double SWATCH_SIZE = 90;
    private static final double SWATCH_ARC = 16;
    private static final double SWATCH_PADDING = 8;

    public ChooseColorPopup(Stage owner, GameController controller) {
        initOwner(owner);
        initModality(Modality.WINDOW_MODAL);
        initStyle(StageStyle.TRANSPARENT);

        StackPane backdrop = new StackPane();
        backdrop.setBackground(new Background(new BackgroundFill(
                javafx.scene.paint.Color.rgb(0, 0, 0, 0.55),
                CornerRadii.EMPTY,
                Insets.EMPTY
        )));

        VBox card = new VBox(16);
        card.setAlignment(Pos.CENTER);
        card.setPadding(new Insets(20));
        card.setBackground(new Background(new BackgroundFill(
                UIConstants.TOP_BAR_BACKGROUND,
                new CornerRadii(18),
                Insets.EMPTY
        )));
        card.setBorder(new Border(new BorderStroke(
                UIConstants.TEXT_PRIMARY,
                BorderStrokeStyle.SOLID,
                new CornerRadii(18),
                new BorderWidths(2)
        )));

        Label title = new Label("Pick a color");
        title.setTextFill(UIConstants.TEXT_PRIMARY);
        title.setFont(Font.font(UIConstants.FONT_PRIMARY, 18));

        GridPane grid = new GridPane();
        grid.setAlignment(Pos.CENTER);
        grid.setHgap(12);
        grid.setVgap(12);
        grid.setPadding(new Insets(6));

        grid.add(colorButton(Color.RED, controller), 0, 0);
        grid.add(colorButton(Color.BLUE, controller), 1, 0);
        grid.add(colorButton(Color.YELLOW, controller), 0, 1);
        grid.add(colorButton(Color.GREEN, controller), 1, 1);

        card.getChildren().addAll(title, grid);
        backdrop.getChildren().add(card);

        Scene scene = new Scene(backdrop, 360, 300);
        scene.setFill(javafx.scene.paint.Color.TRANSPARENT);
        setScene(scene);

        backdrop.setOnMouseClicked(e -> {
            if (e.getButton() == MouseButton.PRIMARY && e.getTarget() == backdrop) {
                close();
            }
        });
    }

    private StackPane colorButton(Color color, GameController controller) {
        Rectangle r = new Rectangle(SWATCH_SIZE, SWATCH_SIZE);
        r.setArcWidth(SWATCH_ARC);
        r.setArcHeight(SWATCH_ARC);
        r.setFill(getColor(color));
        r.setStroke(UIConstants.TEXT_PRIMARY);
        r.setStrokeWidth(2);

        r.setOnMouseClicked(e -> {
            controller.pickColor(color);
            close();
            e.consume();
        });

        StackPane wrapper = new StackPane(r);
        wrapper.setPadding(new Insets(SWATCH_PADDING));
        return wrapper;
    }

    private Paint getColor(Color color) {
        return switch (color) {
            case RED -> UIConstants.RED_CARD;
            case BLUE -> UIConstants.BLUE_CARD;
            case YELLOW -> UIConstants.YELLOW_CARD;
            case GREEN -> UIConstants.GREEN_CARD;
            default -> null;
        };
    }
}
