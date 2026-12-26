import { SuiGrpcClient } from "@mysten/sui/grpc";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { Transaction } from "@mysten/sui/transactions";

const client = new SuiGrpcClient({
    network: "testnet",
    baseUrl: "https://fullnode.testnet.sui.io:443"
})
const keypair = Ed25519Keypair.fromSecretKey(process.env.SUI_PRIVATE_KEY!);
const myAddress = keypair.toSuiAddress();

const PACKAGE_ID = process.env.PACKAGE_ID!;
const ADMIN_CAP_ID = process.env.ADMIN_CAP_ID!;
const TICKET_TYPE = `${PACKAGE_ID}::ticket::EventTicket`;

async function main() {
    console.log("Executor address: ", myAddress);

    const issueTx = new Transaction();
    issueTx.moveCall({
        target: `${PACKAGE_ID}::ticket::issue_ticket`,
        arguments: [
            issueTx.object(ADMIN_CAP_ID),
            issueTx.pure.string("Sui Hands-on 2026"),
            issueTx.pure.address(myAddress)
        ]
    });

    const issueRes = await client.signAndExecuteTransaction({
        signer: keypair,
        transaction: issueTx,
        include: { effects: true, objectTypes: true }
    });

    if (issueRes.$kind === "FailedTransaction") {
        throw new Error(`Transaction failed: ${issueRes.FailedTransaction.status.error?.message}`);
    }

    await client.waitForTransaction({ result: issueRes });

    const owned = await client.listOwnedObjects({
        owner: myAddress,
        type: TICKET_TYPE
    });

    const ticketId = owned.objects[0]?.objectId;
    if (!ticketId) {
        throw new Error("EventTicket not found");
    }
    console.log("EventTicket ID: ", ticketId);

    const updateTx = new Transaction();
    updateTx.moveCall({
        target: `${PACKAGE_ID}::ticket::check_in`,
        arguments: [updateTx.object(ticketId)]
    });
    updateTx.moveCall({
        target: `${PACKAGE_ID}::ticket::add_stamp`,
        arguments: [updateTx.object(ticketId)]
    });

    const updateResult = await client.signAndExecuteTransaction({
        signer: keypair,
        transaction: updateTx,
        include: { effects: true, objectTypes: true }
    });

    if (updateResult.$kind === "FailedTransaction") {
        throw new Error(`Transaction failed: ${updateResult.FailedTransaction.status.error?.message}`);
    }

    await client.waitForTransaction({ result: updateResult });
    console.log("Stamp added!");

    const { object } = await client.getObject({
        objectId: ticketId,
        include: { json: true }
    })
    console.log(
        "Updated Ticket State: ",
        JSON.stringify(object.json, null, 2)
    );
}

main().catch((error) => {
    console.error("Error: ", error);
    process.exit(1);
});