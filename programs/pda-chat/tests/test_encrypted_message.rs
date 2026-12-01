use anchor_lang::prelude::Pubkey;
use anchor_lang::AccountDeserialize;
use anchor_lang::{Id, InstructionData, ToAccountMetas};
use litesvm::LiteSVM;
use pda_chat::encrypted_message::EncryptedMessage;
use pda_chat::{accounts, instruction, ID};
use solana_keypair::{Keypair, Signer};
use solana_transaction::Transaction;

fn setup() -> (LiteSVM, Keypair) {
    let mut svm = LiteSVM::new();

    svm.add_program_from_file(
        ID,
        concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../target/deploy/pda_chat.so"
        ),
    )
    .expect("Failed to load pda_chat program");

    let sender = Keypair::new();
    svm.airdrop(&sender.pubkey(), 2_000_000_000)
        .expect("Airdrop failed");

    (svm, sender)
}

fn encryption_key_pda(owner: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(&[b"encryption_key", owner.as_ref()], &ID).0
}

fn register_key(svm: &mut LiteSVM, owner: &Keypair, public_key: [u8; 32]) {
    let pda = encryption_key_pda(&owner.pubkey());

    let ix = anchor_lang::solana_program::instruction::Instruction {
        program_id: ID,
        accounts: accounts::RegisterEncryptionKey {
            encryption_key: pda,
            owner: owner.pubkey(),
            system_program: anchor_lang::prelude::System::id(),
        }
        .to_account_metas(None),
        data: instruction::RegisterEncryptionKey {
            encryption_public_key: public_key,
        }
        .data(),
    };

    let tx = Transaction::new_signed_with_payer(
        &[ix],
        Some(&owner.pubkey()),
        &[owner],
        svm.latest_blockhash(),
    );

    svm.send_transaction(tx).expect("Key registration failed");
}

fn encrypted_instruction(
    sender: &Keypair,
    recipient: Pubkey,
    message_id: u64,
    sender_encryption_key: [u8; 32],
    recipient_encryption_key: [u8; 32],
    ciphertext: String,
) -> (
    Pubkey,
    anchor_lang::solana_program::instruction::Instruction,
) {
    let id_bytes = message_id.to_le_bytes();

    let (encrypted_message, _) = Pubkey::find_program_address(
        &[b"encrypted_message", sender.pubkey().as_ref(), &id_bytes],
        &ID,
    );

    let sender_key_registry = encryption_key_pda(&sender.pubkey());
    let recipient_key_registry = encryption_key_pda(&recipient);

    let ix = anchor_lang::solana_program::instruction::Instruction {
        program_id: ID,
        accounts: accounts::SendEncryptedMessage {
            encrypted_message,
            sender: sender.pubkey(),
            recipient,
            sender_key_registry,
            recipient_key_registry,
            system_program: anchor_lang::prelude::System::id(),
        }
        .to_account_metas(None),
        data: instruction::SendEncryptedMessage {
            message_id,
            sender_encryption_key,
            recipient_encryption_key,
            nonce: [3; 24],
            ciphertext,
        }
        .data(),
    };

    (encrypted_message, ix)
}

fn submit(
    svm: &mut LiteSVM,
    sender: &Keypair,
    ix: anchor_lang::solana_program::instruction::Instruction,
) -> litesvm::types::TransactionResult {
    let tx = Transaction::new_signed_with_payer(
        &[ix],
        Some(&sender.pubkey()),
        &[sender],
        svm.latest_blockhash(),
    );
    svm.send_transaction(tx)
}

fn delete_encrypted_instruction(
    encrypted_message: Pubkey,
    sender: Pubkey,
) -> anchor_lang::solana_program::instruction::Instruction {
    anchor_lang::solana_program::instruction::Instruction {
        program_id: ID,
        accounts: accounts::DeleteEncryptedMessage {
            encrypted_message,
            sender,
        }
        .to_account_metas(None),
        data: instruction::DeleteEncryptedMessage {}.data(),
    }
}

#[test]
fn test_encrypted_message_stores_fields() {
    let (mut svm, sender) = setup();
    let recipient = Keypair::new();

    svm.airdrop(&recipient.pubkey(), 2_000_000_000)
        .expect("Recipient airdrop failed");
    // Register both wallets' encryption public keys.
    register_key(&mut svm, &sender, [7; 32]);
    register_key(&mut svm, &recipient, [9; 32]);
    let ciphertext = "encrypted-payload".to_string();

    let (pda, ix) = encrypted_instruction(
        &sender,
        recipient.pubkey(),
        42,
        [7; 32],
        [9; 32],
        ciphertext.clone(),
    );

    submit(&mut svm, &sender, ix).expect("Encrypted message should succeed");

    let account = svm
        .get_account(&pda)
        .expect("Encrypted account should exist");
    let mut data: &[u8] = &account.data;
    let message =
        EncryptedMessage::try_deserialize(&mut data).expect("Encrypted account should deserialize");

    assert_eq!(message.sender, sender.pubkey());
    assert_eq!(message.recipient, recipient.pubkey());
    assert_eq!(message.sender_encryption_key, [7; 32]);
    assert_eq!(message.recipient_encryption_key, [9; 32]);
    assert_eq!(message.message_id, 42);
    assert_eq!(message.nonce, [3; 24]);
    assert_eq!(message.ciphertext, ciphertext);
}

#[test]
fn test_duplicate_encrypted_message_id_is_rejected() {
    let (mut svm, sender) = setup();

    let recipient = Keypair::new();

    svm.airdrop(&recipient.pubkey(), 2_000_000_000)
        .expect("Recipient airdrop failed");

    // Register encryption keys for both wallets.
    register_key(&mut svm, &sender, [7; 32]);
    register_key(&mut svm, &recipient, [9; 32]);

    // First message
    let (_, first_ix) = encrypted_instruction(
        &sender,
        recipient.pubkey(),
        7,
        [7; 32],
        [9; 32],
        "ciphertext-one".into(),
    );

    submit(&mut svm, &sender, first_ix).expect("First message should succeed");

    // Duplicate message ID
    let (_, second_ix) = encrypted_instruction(
        &sender,
        recipient.pubkey(),
        7,
        [7; 32],
        [9; 32],
        "ciphertext-two".into(),
    );

    assert!(
        submit(&mut svm, &sender, second_ix).is_err(),
        "Duplicate encrypted message ID should be rejected"
    );
}

#[test]
fn test_empty_ciphertext_is_rejected() {
    let (mut svm, sender) = setup();
    let recipient = Keypair::new().pubkey();

    let (_, ix) = encrypted_instruction(&sender, recipient, 8, [7; 32], [9; 32], String::new());
    assert!(
        submit(&mut svm, &sender, ix).is_err(),
        "Empty ciphertext should be rejected"
    );
}

#[test]
fn test_oversized_ciphertext_is_rejected() {
    let (mut svm, sender) = setup();
    let recipient = Keypair::new().pubkey();

    let (_, ix) = encrypted_instruction(&sender, recipient, 9, [7; 32], [9; 32], "x".repeat(513));
    assert!(
        submit(&mut svm, &sender, ix).is_err(),
        "Ciphertext over 512 bytes should be rejected"
    );
}

#[test]
fn test_wrong_sender_encryption_key_is_rejected() {
    let (mut svm, sender) = setup();
    let recipient = Keypair::new();

    svm.airdrop(&recipient.pubkey(), 2_000_000_000)
        .expect("Recipient airdrop failed");

    // Register the correct keys.
    register_key(&mut svm, &sender, [7; 32]);
    register_key(&mut svm, &recipient, [9; 32]);

    // Supply an incorrect sender key: [8; 32] instead of [7; 32].
    let (_, ix) = encrypted_instruction(
        &sender,
        recipient.pubkey(),
        100,
        [8; 32],
        [9; 32],
        "encrypted-payload".into(),
    );

    assert!(
        submit(&mut svm, &sender, ix).is_err(),
        "Incorrect sender encryption key should be rejected"
    );
}

#[test]
fn test_wrong_recipient_encryption_key_is_rejected() {
    let (mut svm, sender) = setup();
    let recipient = Keypair::new();

    svm.airdrop(&recipient.pubkey(), 2_000_000_000)
        .expect("Recipient airdrop failed");

    // Register the correct keys.
    register_key(&mut svm, &sender, [7; 32]);
    register_key(&mut svm, &recipient, [9; 32]);

    // Supply an incorrect recipient key: [10; 32] instead of [9; 32].
    let (_, ix) = encrypted_instruction(
        &sender,
        recipient.pubkey(),
        101,
        [7; 32],
        [10; 32],
        "encrypted-payload".into(),
    );

    assert!(
        submit(&mut svm, &sender, ix).is_err(),
        "Incorrect recipient encryption key should be rejected"
    );
}

#[test]
fn test_sender_can_delete_encrypted_message_and_recover_rent() {
    let (mut svm, sender) = setup();
    let recipient = Keypair::new();

    svm.airdrop(&recipient.pubkey(), 2_000_000_000)
        .expect("Recipient airdrop failed");

    register_key(&mut svm, &sender, [7; 32]);
    register_key(&mut svm, &recipient, [9; 32]);

    let (message_pda, create_ix) = encrypted_instruction(
        &sender,
        recipient.pubkey(),
        200,
        [7; 32],
        [9; 32],
        "encrypted-payload".into(),
    );

    submit(&mut svm, &sender, create_ix).expect("Encrypted message creation should succeed");

    let account_before = svm
        .get_account(&message_pda)
        .expect("Encrypted message account should exist");

    let sender_balance_before = svm
        .get_account(&sender.pubkey())
        .expect("Sender account should exist")
        .lamports;

    let delete_ix = delete_encrypted_instruction(message_pda, sender.pubkey());

    submit(&mut svm, &sender, delete_ix)
        .expect("Sender should be able to delete encrypted message");

    assert!(
        svm.get_account(&message_pda).is_none(),
        "Encrypted message account should be closed"
    );

    let sender_balance_after = svm
        .get_account(&sender.pubkey())
        .expect("Sender account should still exist")
        .lamports;

    assert!(
        sender_balance_after > sender_balance_before,
        "Sender should recover rent after transaction fees"
    );

    assert!(account_before.lamports > 0);
}

#[test]
fn test_another_wallet_cannot_delete_encrypted_message() {
    let (mut svm, sender) = setup();
    let recipient = Keypair::new();
    let attacker = Keypair::new();

    svm.airdrop(&recipient.pubkey(), 2_000_000_000)
        .expect("Recipient airdrop failed");

    svm.airdrop(&attacker.pubkey(), 2_000_000_000)
        .expect("Attacker airdrop failed");

    register_key(&mut svm, &sender, [7; 32]);
    register_key(&mut svm, &recipient, [9; 32]);

    let (message_pda, create_ix) = encrypted_instruction(
        &sender,
        recipient.pubkey(),
        201,
        [7; 32],
        [9; 32],
        "encrypted-payload".into(),
    );

    submit(&mut svm, &sender, create_ix)
        .expect("Encrypted message creation should succeed");

    let delete_ix =
        delete_encrypted_instruction(message_pda, attacker.pubkey());

    assert!(
        submit(&mut svm, &attacker, delete_ix).is_err(),
        "Another wallet must not be able to delete the sender's message"
    );

    assert!(
        svm.get_account(&message_pda).is_some(),
        "Encrypted message must remain after unauthorized deletion"
    );
}