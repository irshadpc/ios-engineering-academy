import WalletKit

var wallet = Wallet()
#if DIRECT_WRITE
wallet.balance = 60
#elseif INTERNAL_READ
print(wallet.pending)
#else
precondition(wallet.balance == 100)
precondition(!wallet.debit(120))
precondition(wallet.balance == 100)
precondition(wallet.debit(40))
precondition(wallet.balance == 60)
precondition(!wallet.debit(-1))
precondition(!wallet.debit(0))
precondition(wallet.balance == 60)
precondition(wallet.debit(60))
precondition(wallet.balance == 0)
print("Wallet client passed")
#endif
