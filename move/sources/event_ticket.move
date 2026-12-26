module event_ticket::ticket;

use std::string::String;

const EAlreadyCheckedIn: u64 = 0;

public struct AdminCap has key {
    id: UID
}

public struct EventTicket has key {
    id: UID,
    event_name: String,
    checked_in: bool,
    stamps: u64
}

fun init(ctx: &mut TxContext) {
    let admin_cap = AdminCap {
        id: object::new(ctx)
    };
    transfer::transfer(admin_cap, ctx.sender());
}

public fun issue_ticket(
    _: &AdminCap,
    event_name: String,
    recipient: address,
    ctx: &mut TxContext,
) {
    let ticket = EventTicket {
        id: object::new(ctx),
        event_name,
        checked_in: false,
        stamps: 0,
    };
    transfer::transfer(ticket, recipient);
}

public fun check_in(ticket: &mut EventTicket) {
    assert!(!ticket.checked_in, EAlreadyCheckedIn);
    ticket.checked_in = true;
    ticket.stamps = ticket.stamps + 1;
}

public fun add_stamp(ticket: &mut EventTicket) {
    ticket.stamps = ticket.stamps + 1;
}

public fun is_checked_in(ticket: &EventTicket): bool {
    ticket.checked_in
}

public fun stamp_count(ticket: &EventTicket): u64 {
    ticket.stamps
}

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    init(ctx);
}