#[test_only]
module event_ticket::ticket_tests;

use event_ticket::ticket::{Self, AdminCap, EventTicket};
use sui::test_scenario;

#[test]
fun test_issue_and_check_in() {
    let admin = @0xAD;
    let user = @0xB0B;

    let mut scenario = test_scenario::begin(admin);
    {
        ticket::init_for_testing(scenario.ctx());
    };

    scenario.next_tx(admin);
    {
        let admin_cap = scenario.take_from_sender<AdminCap>();
        ticket::issue_ticket(
            &admin_cap,
            b"Sui Hands-on 2026".to_string(),
            user,
            scenario.ctx()
        );
        scenario.return_to_sender(admin_cap);
    };

    scenario.next_tx(user);
    {
        let mut my_ticket = scenario.take_from_sender<EventTicket>();
        assert!(!ticket::is_checked_in(&my_ticket));

        ticket::check_in(&mut my_ticket);
        assert!(ticket::is_checked_in(&my_ticket));
        assert!(ticket::stamp_count(&my_ticket) == 1);

        ticket::add_stamp(&mut my_ticket);
        assert!(ticket::is_checked_in(&my_ticket));
        assert!(ticket::stamp_count(&my_ticket) == 2);

        scenario.return_to_sender(my_ticket);
    };
    scenario.end();
}