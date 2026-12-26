module event_ticket::ticket;

use std::string::String;

const EAlreadyCheckedIn: u64 = 0;

public struct AdminCap has key {
    id: UID
}

public struct EventTicket has key {
    id: UID,
    event_name
}