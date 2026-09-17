package com.group09.Server.States;

import com.group09.Server.DependencyContainer;

public interface State {
    State handleState(DependencyContainer container);
}
